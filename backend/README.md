# IoTGuard backend

The FastAPI service validates manual-analysis uploads, runs the frozen N-BaIoT model and stores analysis summaries in SQLite and full JSON reports on disk. Its live API receives predictions made on the Pi and exposes them to the dashboard.

## Start IoTGuard

Use the [submission README](../README.md#1-start-on-windows) to install and start the app. Open Swagger at `/docs` on the API address printed by the Windows launcher.

## Endpoints

| Endpoint | Purpose |
| --- | --- |
| `POST /predict` | Analyze a CSV or JSON upload and save the resulting `traffic_analysis_v2` report. |
| `GET /model/info` | Return the frozen model identity, hash and feature order. |
| `GET /live/limits` | Return event batch, history and connection limits. |
| `POST /live/sessions` | Create a session and return the ID to use on the Pi. |
| `POST /live/sessions/{id}/events` | Receive prediction batches from the Pi and ignore duplicate event IDs. |
| `POST /live/sessions/{id}/heartbeat` | Record that the Pi is still connected. |
| `GET /live/sessions/{id}/events` | Poll new predictions with the `after_seq` cursor. |
| `GET /live/sessions/{id}/status` | Return connection state and session counters. |
| `POST /live/sessions/{id}/stop` | Stop a session. |
| `POST /pi/connect` | Pair a Pi over Tailscale and check its model hash. |
| `GET /pi/status` | Check the paired Pi. |
| `POST /pi/replay` | Create a session and collect the Pi's bundled predictions. |
| `POST /pi/replay/{id}` | Resend the batch into the same session. |
| `POST /pi/benchmark` | Measure inference on the paired Pi. |
| `POST /files/inspect` | Check that an upload is nonempty and within the size limit, then return its metadata. |
| `GET /analyses` | List saved summaries newest first as `{items, total}`. Supports `limit` (1–100) and `offset` (0 or greater). |
| `GET /analyses/{id}/report` | Download the full JSON report for a saved run. |

The [API guide](../docs/api-and-install-guide.md) details the HTTP contracts. The launcher runs one worker. Restarting the backend clears Pi pairing and Replay sessions.

The upload size limit defaults to 100 MiB (`IOTGUARD_MAX_UPLOAD_MB`). Prediction also limits each file to 100,000 data rows by default (`IOTGUARD_MAX_ANALYSIS_ROWS`). Set overrides before starting the service. The [upload guide](../docs/csv-upload-api-guide.md) shows example requests and HTTP errors.

The [shared loader](app/predictor.py) reads the model and freeze manifest from the repository by default. For alternate locations, set `IOTGUARD_MODEL_PATH` and `IOTGUARD_FREEZE_PATH` before startup. On first model load, the loader checks its SHA-256 against the manifest.

Startup applies [schema.sql](app/schema.sql) to `app/db/traffic.db`. It creates the `analyses` table and removes the old upload-inspection `logs` table. Each successful upload creates a separate run. The backend saves the summary in SQLite and the full response in `app/db/reports/`. Back up the database and report directory together to keep analysis history. Git ignores both.

## Run tests

From the Git checkout root, install the development dependencies in the backend virtual environment and run the tests:

```powershell
.\backend\.venv\Scripts\python.exe -m pip install -e "./backend[dev]"
.\backend\.venv\Scripts\python.exe -m pytest backend/tests -q
```
