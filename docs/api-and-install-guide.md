# IoTGuard API reference

Use the [submission README](../README.md#1-start-on-windows) to install and run IoTGuard. Open `/docs` on the API address printed by the Windows launcher. The command examples use port 8000. Substitute the printed API address when the launcher chooses another port.

## Manual Analysis uploads

`POST /predict` takes one file in a form field named `file`. The file must be `.csv`
or `.json`, UTF-8, at most 100 MiB and 100,000 rows.

**CSV.** The first line holds the 115 feature names in the model's order. Each
following line holds 115 numbers. Optional `sample_name` and `ground_truth` columns
may follow the features. They never enter the model.

**JSON.** An object with `feature_order` (the 115 names, in order), `rows` (arrays of
115 numbers) and an optional `sample_metadata` array with one object per row, using
only `sample_name` and `ground_truth` (`benign`, `malicious`, `0`, `1` or `null`).

Send the example files:

```powershell
curl.exe -F "file=@backend/examples/predict_input.csv"  http://127.0.0.1:8000/predict
curl.exe -F "file=@backend/examples/predict_input.json" http://127.0.0.1:8000/predict
```

Both files hold the same three synthetic rows, so CSV and JSON give the same labels
and probabilities.

**Success (200).** Abbreviated from `backend/examples/predict_success.json` (a real
response for `predict_input.csv`); `results` is cut to the third row.

```json
{
  "schema_version": "traffic_analysis_v2",
  "model": "xgb_frac1_seed42_lr01",
  "threshold": 0.5,
  "runtime": { "numpy": "2.5.4", "xgboost": "3.2.0" },
  "summary": {
    "rows": 3,
    "features": 115,
    "benign": 2,
    "malicious": 1,
    "file_name": "predict_input.csv",
    "input_format": "csv",
    "mode": "manual_analysis",
    "inference_ms": 0.867,
    "malicious_rate": 0.3333333333333333,
    "score_type": "probability_malicious",
    "model": { "id": "xgb_frac1_seed42_lr01", "algorithm": "XGBoost", "sha256": "cb090afa..." },
    "ground_truth": { "provided_rows": 0, "missing_rows": 3, "accuracy": null }
  },
  "results": [
    {
      "row": 3,
      "sample_name": "Synthetic attack-like row",
      "label": "malicious",
      "score": 0.996326744556427,
      "probability_malicious": 0.996326744556427,
      "probability_benign": 0.003673255443572998,
      "confidence": 0.996326744556427,
      "ground_truth": null,
      "correct": null
    }
  ],
  "feature_stats": [ { "feature": "MI_dir_L5_weight", "min": 0.0, "max": 1723.28, "mean": 914.29 } ]
}
```

`results` has one entry per row. A row is `malicious` when
`probability_malicious >= 0.5`. `feature_stats` has one entry per feature (115).
`summary` also holds the preprocessing steps, timings and the ground-truth accuracy,
which is `null` unless the file supplied `ground_truth`. The versions and timings
shown above describe the saved example response; they are not measurements of your
current machine.

**Errors.** `/predict` returns FastAPI's standard `{"detail": "..."}` body.

| Status | When | Example `detail` |
| --- | --- | --- |
| 400 | Wrong extension, encoding, header or values | `Choose a .csv or .json file` |
| 400 | Wrong row length | `Data row 2: expected 115 values` |
| 413 | File larger than the limit | `Choose a file no larger than 100 MiB` |
| 422 | No `file` field in the request | (standard FastAPI list) |
| 503 | Model missing, tampered or unreadable | `The prediction model is unavailable; contact the operator` |

Example of a 400 (a README is not a CSV):

```powershell
curl.exe -i -F "file=@README.md" http://127.0.0.1:8000/predict
```

Saved copies: `backend/examples/predict_error_400.json` and
`backend/examples/predict_error_503.json`.

## Live session API

The paired Pi predicts locally and the laptop backend stores the returned events.
Manual Analysis works independently. The requests below exercise the direct live session API.

| Step | Who | Call |
| --- | --- | --- |
| 1 | Frontend | `POST /live/sessions` with `{"source_name": "raspberry-pi-4"}`; returns `session_id` |
| 2 | Pi | `POST /live/sessions/{id}/events` with a batch of 1 to 100 events |
| 3 | Pi | `POST /live/sessions/{id}/heartbeat` when it has nothing to send |
| 4 | Frontend | `GET /live/sessions/{id}/events?after_seq=N` to fetch new events |
| 5 | Frontend | `GET /live/sessions/{id}/status` for connection state and counters |
| 6 | Frontend | `POST /live/sessions/{id}/stop` |

`GET /live/limits` returns the batch size (100), history size (1,000 events per
session) and connection thresholds (stale after 15 s, offline after 45 s).

Try the whole flow. Replace `ses_xxxxxxxx` with the `session_id` from step 1.

```powershell
curl.exe -X POST -H "Content-Type: application/json" -d "@backend/examples/live_session_create.json" http://127.0.0.1:8000/live/sessions
curl.exe -X POST -H "Content-Type: application/json" -d "@backend/examples/live_event_batch.json" http://127.0.0.1:8000/live/sessions/ses_xxxxxxxx/events
curl.exe "http://127.0.0.1:8000/live/sessions/ses_xxxxxxxx/events?after_seq=0"
curl.exe http://127.0.0.1:8000/live/sessions/ses_xxxxxxxx/status
```

An event sent by the Pi looks like this (a batch also carries the model hash):

```json
{
  "model_sha256": "cb090afa6ad4c3618e20d7c5d635e89aa2d122667ea00835a0acc2f75a4455e6",
  "events": [
    {
      "event_id": "pi4-0000",
      "pi_seq": 0,
      "sample_name": "Synthetic all-zero row",
      "source_row": 0,
      "label": "benign",
      "probability_malicious": 3.159569814670249e-06,
      "ground_truth": null,
      "predicted_at": "2026-11-21T09:00:01Z",
      "inference_ms": 1.8
    }
  ]
}
```

Rules the Pi must follow:

- `event_id` is unique per record and `pi_seq` increases by 1. After a network failure
  the Pi may resend the whole batch. Stored events are reported as `duplicates` and
  not counted twice.
- A jump in `pi_seq` sets `gap_detected`, so lost events are visible.
- `label` must agree with `probability_malicious` at the 0.5 threshold.
- `ground_truth` is `null` unless the labelled replay file supplied it. Accuracy is
  calculated only from events that carry ground truth.
- Sessions and event history are kept in memory. Run one backend worker. A restart
  or development reload clears the sessions, so the frontend must create a new one.

**Live errors** use `{"code": "...", "message": "...", "detail": [...]}`:

| Status | `code` | When |
| --- | --- | --- |
| 404 | `session_not_found` | Unknown session id |
| 409 | `model_mismatch` | The Pi's model hash differs from the backend's; nothing is stored |
| 409 | `session_stopped` | Events or a heartbeat sent to a stopped session |
| 413 | `payload_too_large` | More than 100 events in one batch |
| 422 | `validation_error` | Invalid body, for example a probability outside 0 to 1 |

Session creation, event ingestion and heartbeat requests also return a plain 503
`{"detail": "..."}` if the model cannot be loaded.

The [verified Pi predictor handoff](https://github.com/sonnnguyennn/cos30049hn-grp1_5/blob/c03e7b733c4de63322709b3a8ffb5390cc067a5e/docs/a3-pi-predictor-handoff.md)
covers standalone predictions from pre-extracted feature rows. The [Pi replay runbook](pi-replay-sender.md)
covers the paired Replay flow and duplicate checks.

## Endpoints

| Method and path | Purpose |
| --- | --- |
| `POST /predict` | Classify an uploaded CSV or JSON file and save the report |
| `GET /model/info` | Model name, SHA-256, threshold and the 115 feature names |
| `GET /live/limits` | Live limits and thresholds |
| `POST /live/sessions` | Start a live session |
| `POST /live/sessions/{id}/stop` | Stop a session |
| `POST /live/sessions/{id}/events` | Pi sends a batch of predictions |
| `POST /live/sessions/{id}/heartbeat` | Pi keep-alive |
| `GET /live/sessions/{id}/events` | Poll new events with `after_seq` |
| `GET /live/sessions/{id}/status` | Connection state and counters |
| `POST /pi/connect` | Check and pair a Pi over Tailscale |
| `GET /pi/status` | Check the paired device and its model hash |
| `POST /pi/replay` | Start a session and collect the Pi's bundled predictions |
| `POST /pi/replay/{id}` | Resend the batch into an active session |
| `POST /pi/benchmark` | Measure inference on the paired Pi |
| `POST /files/inspect` | Check an upload and return its metadata |
| `GET /analyses` | List saved analysis summaries with `limit` and `offset` |
| `GET /analyses/{id}/report` | Download a saved JSON report |

The full schemas are in `/docs` on the printed API address. Design details for the live API are in
the [live API contract](live-api-contract.md).
