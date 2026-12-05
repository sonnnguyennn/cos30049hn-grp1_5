"""The loopback backend brokers a small set of commands to a paired Pi."""

from dataclasses import dataclass
from datetime import datetime
from http.client import HTTPConnection, HTTPException
from ipaddress import IPv4Address, IPv4Network
import json
from threading import Lock
from typing import Literal

from fastapi import APIRouter
from pydantic import Field, ValidationError

from .analyze_csv import load_model
from .live import LiveError, create_session, get_status, ingest_events, stop_session
from .live_schemas import EventBatch, SessionCreate, Strict

router = APIRouter(prefix="/pi", tags=["pi"])
TAILSCALE = IPv4Network("100.64.0.0/10")
PI_PORT = 8765
MAX_REPLY_BYTES = 64 * 1024


class PairRequest(Strict):
    address: IPv4Address
    pairing_code: str = Field(pattern=r"^[a-f0-9]{32}$")


class PiInfo(Strict):
    address: IPv4Address
    device: str = Field(min_length=1, max_length=255)
    model_sha256: str = Field(pattern=r"^[a-f0-9]{64}$")
    model_id: str = Field(min_length=1, max_length=255)


class BenchmarkBatch(Strict):
    batch_size: Literal[1, 3, 30]
    measured_calls: int = Field(gt=0)
    warmup_calls: int = Field(ge=0)
    p50_ms_per_call: float = Field(gt=0, allow_inf_nan=False)
    p95_ms_per_call: float = Field(gt=0, allow_inf_nan=False)
    rows_per_second: float = Field(gt=0, allow_inf_nan=False)


class PiBenchmark(PiInfo):
    hardware: str = Field(min_length=1, max_length=255)
    started_at: datetime
    xgboost_threads: int = Field(gt=0)
    batches: list[BenchmarkBatch] = Field(min_length=2, max_length=3)


@dataclass(frozen=True)
class Pair:
    address: IPv4Address
    code: str


_lock = Lock()
_pair: Pair | None = None


def _request(pair: Pair, method: str, path: str, *, timeout=4):
    connection = HTTPConnection(str(pair.address), PI_PORT, timeout=timeout)
    try:
        connection.request(method, path, headers={"Authorization": f"Bearer {pair.code}"})
        response = connection.getresponse()
        if response.status == 401:
            raise LiveError(409, "pi_code_rejected", "The Pi rejected the code. Connect again with its current code.")
        if response.status == 409:
            raise LiveError(409, "pi_busy", "The Pi is busy. Try again when its current operation finishes.")
        if response.status != 200:
            raise LiveError(502, "pi_request_failed", f"The Pi returned HTTP {response.status}.")
        result = response.read(MAX_REPLY_BYTES + 1)
        if len(result) > MAX_REPLY_BYTES:
            raise LiveError(502, "pi_invalid_response", "The Pi response exceeded its size limit.")
        return json.loads(result)
    except (OSError, HTTPException) as error:
        raise LiveError(503, "pi_offline",
                        "Cannot reach the Pi over Tailscale. Check that start-pi.sh is still running.") from error
    except (UnicodeError, ValueError) as error:
        raise LiveError(502, "pi_invalid_response", "The Pi returned invalid JSON.") from error
    finally:
        connection.close()


def _check_device(pair: Pair) -> PiInfo:
    try:
        device = PiInfo.model_validate(_request(pair, "GET", "/v1/info"))
    except ValidationError as error:
        raise LiveError(502, "pi_invalid_response", "The Pi returned invalid device information.") from error
    if device.address != pair.address:
        raise LiveError(502, "pi_invalid_response", "The Pi reported a different Tailscale address.")
    if device.model_sha256 != load_model().model_sha256:
        raise LiveError(409, "model_mismatch", "Pi model hash differs. Use the same submission ZIP on both devices.")
    return device


def _current_pair():
    with _lock:
        return _pair


def _require_pair():
    pair = _current_pair()
    if pair is None:
        raise LiveError(409, "pi_not_connected", "Use Connect Pi before starting this operation.")
    return pair


@router.post("/connect", response_model=PiInfo)
def connect(body: PairRequest):
    global _pair
    if body.address not in TAILSCALE:
        raise LiveError(422, "pi_address", "Enter the Pi's Tailscale IPv4 address (100.64.0.0/10).")
    pair = Pair(body.address, body.pairing_code)
    device = _check_device(pair)
    with _lock:
        _pair = pair
    return device


@router.get("/status", response_model=PiInfo | None)
def status():
    pair = _current_pair()
    return _check_device(pair) if pair else None


def _receive_replay(pair: Pair, session_id: str):
    if get_status(session_id).session.state == "stopped":
        raise LiveError(409, "session_stopped", "The session has been stopped")
    try:
        payload = EventBatch.model_validate(_request(pair, "POST", f"/v1/replay/{session_id}"))
    except ValidationError as error:
        raise LiveError(502, "pi_invalid_response", "The Pi returned invalid replay predictions.") from error
    return ingest_events(session_id, payload)


@router.post("/replay", status_code=201)
def start_replay(body: SessionCreate):
    pair = _require_pair()
    _check_device(pair)
    session = create_session(body)
    try:
        _receive_replay(pair, session.session_id)
    except LiveError:
        stop_session(session.session_id)
        raise
    return session


@router.post("/replay/{session_id}")
def resend_replay(session_id: str):
    return _receive_replay(_require_pair(), session_id)


@router.post("/benchmark", response_model=PiBenchmark)
def run_benchmark():
    pair = _require_pair()
    device = _check_device(pair)
    try:
        result = PiBenchmark.model_validate(_request(pair, "POST", "/v1/benchmark", timeout=45))
    except ValidationError as error:
        raise LiveError(502, "pi_invalid_response", "The Pi returned invalid benchmark metrics.") from error
    if result.address != device.address or result.model_sha256 != device.model_sha256:
        raise LiveError(409, "model_mismatch", "The Pi model identity changed during the benchmark.")
    if [batch.batch_size for batch in result.batches] not in ([1, 3], [1, 3, 30]):
        raise LiveError(502, "pi_invalid_response", "The Pi returned unexpected benchmark batch sizes.")
    return result
