"""Send frozen-model predictions to a live session created by the web UI or Swagger."""

from __future__ import annotations

import argparse
import hashlib
import http.client
import importlib.util
import json
import sys
import time
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import quote, urlsplit

REPO_ROOT = Path(__file__).resolve().parents[1]
MAX_BATCH_SIZE = 100
RETRYABLE_STATUS = {408, 429, 500, 502, 503, 504}
ATTEMPTS = 3


def load_predictor(artifacts):
    path = artifacts / "predictor.py" if artifacts else REPO_ROOT / "backend/app/predictor.py"
    spec = importlib.util.spec_from_file_location("predictor", path)
    predictor = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(predictor)
    if artifacts:
        return predictor.FrozenPredictor(artifacts / "model.json", artifacts / "freeze.json")
    return predictor.get_predictor()


def build_batch(input_path, predictor, session_id):
    return build_batch_from_data(
        json.loads(input_path.read_text(encoding="utf-8")), predictor, session_id
    )


def build_batch_from_data(data, predictor, session_id):
    if not isinstance(data, dict) or data.get("feature_order") != predictor.feature_order:
        raise ValueError("Input feature_order must match the frozen order of 115 features")
    rows = data.get("rows")
    if not isinstance(rows, list) or not 1 <= len(rows) <= MAX_BATCH_SIZE:
        raise ValueError(f"Input must contain 1 to {MAX_BATCH_SIZE} rows for one event batch")

    result = predictor.predict(rows)
    predicted_at = datetime.now(timezone.utc).isoformat(timespec="milliseconds")
    # A fresh replay session starts at zero. Hashing the ID keeps event IDs within the API limit.
    event_prefix = hashlib.sha256(session_id.encode("utf-8")).hexdigest()[:16]
    events = [
        {
            "event_id": f"replay-{event_prefix}-{seq}",
            "pi_seq": seq,
            "label": label,
            "probability_malicious": probability,
            "predicted_at": predicted_at,
        }
        for seq, (label, probability) in enumerate(
            zip(result["labels"], result["probabilities"], strict=True)
        )
    ]
    return {"model_sha256": result["model_sha256"], "events": events}


def send_batch(backend_url, session_id, body):
    url = urlsplit(backend_url)
    path = f"{url.path.rstrip('/')}/live/sessions/{quote(session_id, safe='')}/events"
    connection_type = (
        http.client.HTTPSConnection if url.scheme == "https" else http.client.HTTPConnection
    )
    for attempt in range(1, ATTEMPTS + 1):
        connection = connection_type(url.hostname, url.port, timeout=10)
        try:
            connection.request(
                "POST", path, body=body, headers={"Content-Type": "application/json"}
            )
            response = connection.getresponse()
            response_body = response.read()
        except (OSError, http.client.HTTPException) as error:
            failure = str(error)
        else:
            if response.status == 200:
                result = json.loads(response_body)
                if not isinstance(result, dict) or any(
                    type(result.get(key)) is not int for key in ("accepted", "duplicates")
                ):
                    raise ValueError("Backend returned invalid EventBatch counters")
                return result
            failure = f"HTTP {response.status} {response_body.decode('utf-8', errors='replace')}"
            if response.status not in RETRYABLE_STATUS:
                raise RuntimeError(failure)
        finally:
            connection.close()

        if attempt == ATTEMPTS:
            raise RuntimeError(f"Sending failed after {ATTEMPTS} attempts: {failure}")
        print(f"Attempt {attempt} failed: {failure}. Retrying the same payload.", file=sys.stderr)
        time.sleep(2 ** (attempt - 1))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--backend-url", required=True, help="Backend base URL, without /docs")
    parser.add_argument(
        "--session-id", required=True, help="Session ID copied from Start or Swagger"
    )
    parser.add_argument(
        "--input", required=True, type=Path, help="JSON with feature_order and rows"
    )
    parser.add_argument(
        "--artifacts", type=Path, help="Directory with predictor.py, model.json and freeze.json"
    )
    parser.add_argument(
        "--output", type=Path, default=Path("event_batch.json"), help="New payload file"
    )
    args = parser.parse_args()

    backend_url = args.backend_url.strip().rstrip("/")
    session_id = args.session_id.strip()
    try:
        url = urlsplit(backend_url)
        if (
            url.scheme not in ("http", "https")
            or not url.hostname
            or url.username is not None
            or url.query
            or url.fragment
        ):
            raise ValueError(
                "Use an HTTP(S) backend base URL without credentials, query or fragment"
            )
        # Accessing port validates it before the payload is created.
        _ = url.port
        if not session_id:
            raise ValueError("Provide the session ID returned by the web UI or Swagger")

        predictor = load_predictor(args.artifacts)
        batch = build_batch(args.input, predictor, session_id)
        body = (json.dumps(batch, indent=2, allow_nan=False) + "\n").encode("utf-8")
        with args.output.open("xb") as output:
            output.write(body)
        print(
            json.dumps(
                {
                    "backend_url": backend_url,
                    "session_id": session_id,
                    "model_sha256": batch["model_sha256"],
                    "event_batch": str(args.output.resolve()),
                    "event_batch_sha256": hashlib.sha256(body).hexdigest(),
                }
            ),
            flush=True,
        )

        result = send_batch(backend_url, session_id, body)
        if result["accepted"] + result["duplicates"] != len(batch["events"]):
            raise RuntimeError("Backend counters do not account for every replay event")
        print(json.dumps(result))
    except FileExistsError:
        parser.exit(
            1,
            f"Payload already exists at {args.output}. Use it to resend or choose a new output.\n",
        )
    except (OSError, ImportError, RuntimeError, ValueError, TypeError, KeyError) as error:
        parser.exit(1, f"Replay sender: {error}\n")


if __name__ == "__main__":
    main()
