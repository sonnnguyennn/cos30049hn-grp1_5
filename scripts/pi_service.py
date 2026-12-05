"""Serve fixed IoTGuard operations on the Pi's Tailscale address."""

from functools import lru_cache
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from ipaddress import IPv4Address, IPv4Network
import json
from pathlib import Path
import platform
import re
import secrets
import sys
from threading import Lock

from pi_replay_sender import build_batch, load_predictor

PORT = 8765
TAILSCALE = IPv4Network("100.64.0.0/10")
SESSION_PATH = re.compile(r"/v1/replay/(ses_[a-f0-9]{8})")
ROOT = Path(__file__).resolve().parents[1]
FIXTURE = ROOT / "backend/model/replay-input.json"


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

    token = secrets.token_hex(16)
    device = {"device": platform.node(), "address": address,
              "model_sha256": predictor.model_sha256, "model_id": predictor.model_id}
    busy = Lock()

    @lru_cache(maxsize=128)
    def predict_session(session_id):
        return build_batch(FIXTURE, predictor, session_id)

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
            if not match:
                self.json_response(404, {"message": "Unknown Pi operation."})
                return
            if not busy.acquire(blocking=False):
                self.json_response(409, {"message": "Pi inference is busy. Try again."})
                return
            try:
                self.json_response(200, predict_session(match[1]))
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
