# Run Pi replay from the A3 ZIP

The A3 submission ZIP includes the shared predictor, frozen model and three A2 `VALIDATION` rows. Each row has 115 features in the frozen order.

## 1. Start the laptop and copy the session ID

1. Extract the A3 ZIP on the laptop and the Pi. On the laptop, do the [Windows setup](../README.md#install-and-run-the-a3-submission-zip-on-windows). Set the backend's `--host` to the laptop's existing lab LAN or Tailscale IPv4 address so the Pi can reach it. Keep `--workers 1`. Set `NEXT_PUBLIC_API_URL` to that same backend URL before starting the frontend.
2. In the browser, open **Prediction → Replay monitoring**, enter a replay name, click **Start replay** and click **Copy ID**. Leave this tab open while the Pi sends its predictions.

## 2. Send from the Pi

On the Pi, open a bash terminal at the root of the extracted A3 ZIP. It contains `SOURCE_COMMIT.txt`, `scripts/` and `backend/`. These commands extract the bundled A2 examples and install their inference dependencies into a local Python environment.

```bash
python3 -m zipfile -e IoTGuard_Primary_XGBoost_Handoff.zip a2-handoff
python3 -m venv .pi-venv
.pi-venv/bin/python -m pip install -r a2-handoff/requirements.txt
```

In the same terminal, paste the laptop's backend URL and the ID copied from the browser into the first two lines. Keep the output directory for this run.

```bash
url='http://LAPTOP_ADDRESS:8000'
sid='PASTE_SESSION_ID_HERE'
export IOTGUARD_MODEL_PATH="$PWD/backend/model/model.json"
export IOTGUARD_FREEZE_PATH="$PWD/backend/model/freeze.json"
run_dir="$(mktemp -d ./replay.XXXXXX)"
set -o pipefail
.pi-venv/bin/python scripts/pi_replay_sender.py \
  --backend-url "$url" --session-id "$sid" \
  --input a2-handoff/example_input.json \
  --output "$run_dir/event_batch.json" 2>&1 | tee "$run_dir/replay.log"
```

## 3. Check results and stop

The browser starts with **Waiting for predictions from the Pi**. After the send, **Received** should be 3 and the rows should be **benign → malicious → benign**, matching `a2-handoff/example_expected.json`. **Last Pi contact** shows when the backend last heard from the Pi. Click **Stop replay** in the session card when finished. **Replay stopped** appears in the card and the received results stay visible.

## Extra checks

- Verify the bundled A2 ZIP with `sha256sum IoTGuard_Primary_XGBoost_Handoff.zip` on the Pi or `Get-FileHash -Algorithm SHA256 .\IoTGuard_Primary_XGBoost_Handoff.zip` on Windows. Expect `6ff11f67d25c75822b51936cfa22a7746b6a28ed7f2cc4de7b39cfee89ed6d77`. Inside it, `manifest.json` lists the file checksums and `example_lineage.json` identifies the VALIDATION source.
- Before clicking **Stop replay**, use the commands below to inspect cursor reads and resend the original bytes. Use the `next_after_seq` from the first page. For the three A2 rows it is 2. The [live API contract](live-api-contract.md) gives the response fields.
- Expect the resend to report zero accepted and three duplicates with **Received** still 3. After clicking **Stop replay**, the final command should return HTTP 409 with `session_stopped`. Save `replay.log`, the JSON responses and the browser screenshot with the same session ID.

```bash
events_url="$url/live/sessions/$sid/events"
curl -fsS "$events_url?after_seq=0&limit=2" | tee "$run_dir/page-1.json"
curl -fsS "$events_url?after_seq=2&limit=2" | tee "$run_dir/page-2.json"
curl -fsS -H 'Content-Type: application/json' \
  --data-binary "@$run_dir/event_batch.json" "$events_url" | tee "$run_dir/resend.json"
curl -fsS "$url/live/sessions/$sid/status" | tee "$run_dir/status.json"
# Click Stop replay in the browser, then run the next command.
curl -sS -i -H 'Content-Type: application/json' \
  --data-binary "@$run_dir/event_batch.json" "$events_url" | tee "$run_dir/after-stop.txt"
```

Earlier evidence is available in the [local browser test receipt](pi-replay-local-result.json) and the [November 28 Pi network receipt](https://github.com/sonnnguyennn/cos30049hn-grp1_5/blob/12ae4cec131d3583ffc10cad102cc237512a0ca9/docs/a3-pi-backend-network-result.json).
