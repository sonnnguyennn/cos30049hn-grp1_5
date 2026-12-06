"""Serve fixed IoTGuard operations on the Pi's Tailscale address."""

from functools import lru_cache
from datetime import datetime, timezone
import hashlib
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
import json
from pathlib import Path
import platform
import re
import secrets
import sys
from threading import Lock
from time import perf_counter_ns

import numpy as np

from pi_replay_sender import build_batch_from_data, load_predictor

PORT = 8765
TAILSCALE = IPv4Network("100.64.0.0/10")
SESSION_PATH = re.compile(r"/v1/replay/(ses_[a-f0-9]{8})(/validation-30)?")
ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / "backend/model/replay-input.json"
VALIDATION_30_SHA256 = "e73285bec9f22edbbe92154d7859c562508c50c366304d120780e64016aada34"
BENCHMARK_ROUNDS = 3
WARMUP_CALLS_PER_ROUND = 10
TIMED_CALLS_PER_ROUND = 200


def benchmark(predictor, short_rows, long_rows):
    started = datetime.now(timezone.utc).isoformat()
    singles = [[row] for row in short_rows]
    batches = {1: singles, 3: [short_rows]}
    if long_rows is not None:
        batches[30] = [long_rows]
    results = []
    for size, inputs in batches.items():
        times = []
        for round_index in range(BENCHMARK_ROUNDS):
            warmup_start = round_index * WARMUP_CALLS_PER_ROUND
            timed_start = round_index * TIMED_CALLS_PER_ROUND
            for i in range(WARMUP_CALLS_PER_ROUND):
                predictor.predict(inputs[(warmup_start + i) % len(inputs)])
            for i in range(TIMED_CALLS_PER_ROUND):
                batch = inputs[(timed_start + i) % len(inputs)]
                before = perf_counter_ns()
                predictor.predict(batch)
                times.append(perf_counter_ns() - before)
        p50, p95 = np.percentile(times, [50, 95], method="linear") / 1_000_000
        results.append(
            {
                "batch_size": size,
                "measured_calls": len(times),
                "warmup_calls": BENCHMARK_ROUNDS * WARMUP_CALLS_PER_ROUND,
                "p50_ms_per_call": float(p50),
                "p95_ms_per_call": float(p95),
                "rows_per_second": size * len(times) * 1_000_000_000 / sum(times),
            }
        )
    return {"started_at": started, "batches": results}


def serve(address):
    if IPv4Address(address) not in TAILSCALE:
        raise ValueError("Use the Pi's Tailscale IPv4 address.")
    predictor = load_predictor(None)
    fixture = json.loads(FIXTURE.read_bytes())
    if len(fixture["rows"]) != 3 or fixture["feature_order"] != predictor.feature_order:
        raise ValueError("The packaged Replay fixture must contain three frozen feature rows.")
    expected = json.loads(FIXTURE.with_name("replay-expected.json").read_bytes())
    actual = predictor.predict(fixture["rows"])
    if any(actual[key] != expected[key] for key in ("labels", "probabilities")):
        raise ValueError("The Pi model does not match the packaged Replay reference.")

    approved_fixture = None
    long_fixture = FIXTURE.with_name("validation-30.json")
    if long_fixture.is_file():
        raw = long_fixture.read_bytes()
        if hashlib.sha256(raw).hexdigest() == VALIDATION_30_SHA256:
            approved_fixture = json.loads(raw)
        else:
            print(
                "Ignoring validation-30.json because its hash differs from the approved fixture.",
                file=sys.stderr,
            )
    try:
        hardware = Path("/sys/firmware/devicetree/base/model").read_text().strip("\0\n")
    except OSError:
        hardware = platform.machine()
    token = secrets.token_hex(16)
    device = {
        "device": platform.node(),
        "address": address,
        "model_sha256": predictor.model_sha256,
        "model_id": predictor.model_id,
    }
    busy = Lock()

    @lru_cache(maxsize=128)
    def predict_session(session_id, use_validation_30):
        data = approved_fixture if use_validation_30 else fixture
        return build_batch_from_data(data, predictor, session_id)

    class Handler(BaseHTTPRequestHandler):
        def setup(self):
            self.request.settimeout(8)
            super().setup()

        def json_response(self, status, data):
            payload = json.dumps(data, allow_nan=False).encode("utf-8")
            self.send_response(status)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(payload)))
            self.end_headers()
            self.wfile.write(payload)

        def authorised(self):
            provided = self.headers.get("Authorization", "")
            if secrets.compare_digest(provided.encode(), f"Bearer {token}".encode()):
                return True
            self.json_response(401, {"message": "Pairing code was rejected."})
            return False

        def do_GET(self):
            if not self.authorised():
                return
            if self.path == "/v1/info":
                self.json_response(200, device)
            else:
                self.json_response(404, {"message": "Unknown Pi operation."})

        def do_POST(self):
            if not self.authorised():
                return
            match = SESSION_PATH.fullmatch(self.path)
            is_benchmark = self.path == "/v1/benchmark"
            if not match and not is_benchmark:
                self.json_response(404, {"message": "Unknown Pi operation."})
                return
            use_validation_30 = bool(match and match[2])
            if use_validation_30 and approved_fixture is None:
                self.json_response(
                    422, {"message": "The approved VALIDATION fixture is unavailable."}
                )
                return
            if not busy.acquire(blocking=False):
                self.json_response(409, {"message": "Pi inference is busy. Try again."})
                return
            try:
                if is_benchmark:
                    long_rows = approved_fixture["rows"] if approved_fixture is not None else None
                    metrics = benchmark(predictor, fixture["rows"], long_rows)
                    self.json_response(
                        200, {**metrics, **device, "hardware": hardware, "xgboost_threads": 2}
                    )
                else:
                    self.json_response(200, predict_session(match[1], use_validation_30))
            finally:
                busy.release()

    with ThreadingHTTPServer((address, PORT), Handler) as server:
        print(f"Pi Tailscale address: {address}", flush=True)
        print(f"Pairing code: {token}", flush=True)
        print("Enter these in Connect Pi. Press Ctrl+C here to stop.", flush=True)
        server.serve_forever()


if __name__ == "__main__":
    try:
        serve(sys.argv[1])
    except KeyboardInterrupt:
        print("\nPi service stopped.")
