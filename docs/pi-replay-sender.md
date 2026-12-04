# Pi replay monitoring

For A3, the sender uses the three pre-extracted `VALIDATION` rows from the A2 inference handoff. Each row contains 115 raw features in frozen order. Capture and feature extraction come after A3.

## Verify the A2 input

`IoTGuard_Primary_XGBoost_Handoff.zip` is included at the root of the release package. If you are working from a plain Git checkout instead, download it from the project Drive. With a terminal in the folder that contains the ZIP, verify its SHA-256 before extracting into a separate directory.

```bash
printf '%s  %s\n' \
  '6ff11f67d25c75822b51936cfa22a7746b6a28ed7f2cc4de7b39cfee89ed6d77' \
  'IoTGuard_Primary_XGBoost_Handoff.zip' | sha256sum -c -
```

On Windows, run `Get-FileHash -Algorithm SHA256 .\IoTGuard_Primary_XGBoost_Handoff.zip` in PowerShell and compare the hash above. The extracted `example_input.json` provides the rows, `example_expected.json` provides reference predictions, `example_lineage.json` records their validation partition, and `manifest.json` lists the file hashes.

## Start on the web and send from the Pi

1. Open **Prediction → Replay monitoring**. Enter `pi-validation`, click **Start replay**, then **Copy ID**. Alternatively, use the backend's `/docs` on the laptop and send `{"source_name":"pi-validation"}` with `POST /live/sessions`. Copy the `session_id` from the HTTP 201 response. Run the backend with one worker so the browser and Pi share the same in-memory session.
2. On the Pi, open a terminal **in the root of the GitHub checkout** containing `scripts/pi_replay_sender.py`. Set `url` to the backend address reachable from the Pi and `sid` to the copied ID. The example URL below is the lab address from the earlier run. Use the address the lab owner provides for your run.

```bash
a2="$HOME/.local/share/iotguard-a3/pi-frozen-handoff-20261123-135517"
assets="$HOME/.local/share/iotguard-a3/pi-backend-network-20261128-102421"
url='http://100.122.150.69:18080'
sid='ses_REPLACE_WITH_COPIED_ID'
bundle="$a2/bundle"
run_dir="$(mktemp -d)"

"$a2/.venv/bin/python" --version
ls "$assets/predictor.py" "$assets/model.json" "$assets/freeze.json"
ls "$bundle/example_input.json" "$bundle/example_expected.json" \
   "$bundle/example_lineage.json" "$bundle/manifest.json"

"$a2/.venv/bin/python" - "$bundle" <<'PY'
import hashlib
import json
import sys
from pathlib import Path

bundle = Path(sys.argv[1])
manifest = json.loads((bundle / "manifest.json").read_text())
for name in ("example_input.json", "example_expected.json", "example_lineage.json"):
    actual = hashlib.sha256((bundle / name).read_bytes()).hexdigest()
    if actual != manifest["files"][name]["sha256"]:
        raise SystemExit(f"SHA-256 mismatch: {name}")
if json.loads((bundle / "example_lineage.json").read_text())["partition"] != "VALIDATION":
    raise SystemExit("Expected the VALIDATION partition")
print("Validated the three A2 input files.")
PY
```

After the input check passes, run the sender from the same directory.

```bash
set -o pipefail
"$a2/.venv/bin/python" scripts/pi_replay_sender.py \
  --backend-url "$url" \
  --session-id "$sid" \
  --input "$bundle/example_input.json" \
  --artifacts "$assets" \
  --output "$run_dir/event_batch.json" 2>&1 | tee "$run_dir/replay.log"
```

The lab environment in the previous run used Python 3.11.9. `--artifacts` loads the verified lab copy of the shared predictor, model and freeze. From a complete checkout with the backend Python environment and frozen assets present, omit `--artifacts` to use the repository copy. The sender writes its payload before posting and requires a new output path for each run. It retries transient transport and HTTP failures with the exact same bytes. The first successful delivery to a fresh session should return `accepted=3, duplicates=0`. If the backend committed an earlier attempt whose response was lost, the retry reports the corresponding duplicates.

## Read, resend and stop

Keep using the same `url`, `sid` and `run_dir`. In Swagger, use **GET /live/sessions/{session_id}/events** with `after_seq=0` and `limit=2`. Use the returned `next_after_seq` to read the third row. Compare the labels and probabilities with `example_expected.json`.

The following terminal commands record the cursor reads, comparison and resend. Run them before stopping.

```bash
events_url="$url/live/sessions/$sid/events"
curl -fsS "$events_url?after_seq=0&limit=2" | tee "$run_dir/page-1.json"
cursor="$("$a2/.venv/bin/python" -c \
  'import json, sys; print(json.load(open(sys.argv[1]))["next_after_seq"])' \
  "$run_dir/page-1.json")"
curl -fsS "$events_url?after_seq=$cursor&limit=2" | tee "$run_dir/page-2.json"

"$a2/.venv/bin/python" - "$bundle/example_expected.json" "$run_dir" <<'PY'
import json
import math
import sys
from pathlib import Path

expected = json.loads(Path(sys.argv[1]).read_text())
pages = (Path(sys.argv[2]) / f"page-{i}.json" for i in (1, 2))
events = [event for page in pages for event in json.loads(page.read_text())["events"]]
assert [event["server_seq"] for event in events] == [1, 2, 3]
assert [event["label"] for event in events] == expected["labels"]
assert all(math.isclose(event["probability_malicious"], probability, rel_tol=0, abs_tol=1e-12)
           for event, probability in zip(events, expected["probabilities"], strict=True))
print("The three stored predictions match example_expected.json.")
PY

curl -fsS -H 'Content-Type: application/json' \
  --data-binary "@$run_dir/event_batch.json" "$events_url" | tee "$run_dir/resend.json"
curl -fsS "$url/live/sessions/$sid/status" | tee "$run_dir/status.json"
```

The resend should report `accepted=0, duplicates=3`. Status should still report `total_received=3`. Click **Stop replay** in the UI or execute **POST /live/sessions/{session_id}/stop** in Swagger. Check the rejection using the original payload.

```bash
curl -sS -i -H 'Content-Type: application/json' \
  --data-binary "@$run_dir/event_batch.json" "$events_url" | tee "$run_dir/after-stop.txt"
```

Expect HTTP 409 with `code: session_stopped`. Keep `replay.log`, the payload, the two event pages, the resend and status responses, and the rejection in the handoff folder. The sender logs the session ID, backend URL, model hash and payload hash.

The [local browser test receipt](pi-replay-local-result.json) records Start, send, cursor reads, resend and Stop using [three synthetic rows](../backend/examples/predict_input.json). The corresponding format is shown in the [sample EventBatch](../backend/examples/live_event_batch.json). The [November 28 Pi network receipt](https://github.com/sonnnguyennn/cos30049hn-grp1_5/blob/12ae4cec131d3583ffc10cad102cc237512a0ca9/docs/a3-pi-backend-network-result.json) records the A2 predictions and a session created by the earlier network checker.
