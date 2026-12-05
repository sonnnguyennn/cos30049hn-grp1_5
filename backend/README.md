# IoTGuard backend

The FastAPI backend runs **Manual analysis**, saves reports and connects to the Raspberry Pi for Replay and Benchmark.

## First-time setup on Windows

Use the **backend PowerShell window** at the ZIP root.

1. Create the virtual environment. The folder `backend/.venv` should appear.

   ```powershell
   py -3.12 -m venv backend/.venv
   ```

2. Install the backend and its dependencies. Wait for pip to finish.

   ```powershell
   .\backend\.venv\Scripts\python.exe -m pip install -e "./backend[dev]"
   ```

## Start or restart the backend

Use the **backend PowerShell window** at the ZIP root.

1. Start the API. Uvicorn should report `http://127.0.0.1:8000`. If port 8000 is busy, close the application using it before retrying.

   ```powershell
   .\backend\.venv\Scripts\python.exe -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1
   ```

2. Open [model info](http://127.0.0.1:8000/model/info). Verify that `feature_count` is 115 and `model_sha256` is present. If model loading fails, check that the complete ZIP was extracted, including `backend/model/model.json` and `backend/model/freeze.json`.

Keep the backend window open while using the dashboard. Press **Ctrl+C** there to stop it. Restarting clears in-memory Pi pairing and Replay sessions. Saved Manual Analysis runs remain on disk.

## Endpoints

| Endpoint | Purpose |
| --- | --- |
| `POST /predict` | Analyze a CSV or JSON upload. |
| `GET /model/info` | Get the model identity, hash and feature order. |
| `POST /pi/connect` | Pair with a Pi and verify its model hash. |
| `GET /pi/status` | Check the paired Pi. |
| `POST /pi/replay?paced=true` | Start the 30-record Replay. |
| `POST /pi/replay/{id}` | Request the three-record smoke batch again. |
| `POST /pi/benchmark` | Measure inference on the paired Pi. |
| `GET /analyses` | List saved Manual Analysis runs. |
| `GET /analyses/{id}/report` | Download a saved report. |

See [Swagger](http://127.0.0.1:8000/docs), the [API guide](../docs/api-and-install-guide.md) and the [Live API contract](../docs/live-api-contract.md). Uploads are limited to 100 MiB and 100,000 data rows by default. See the [upload guide](../docs/csv-upload-api-guide.md) for request examples.

The [predictor](app/predictor.py) verifies the model SHA-256 against the freeze manifest. The ZIP uses the paired files in `backend/model/`. A Git checkout can use its default tracked artifacts or set `IOTGUARD_MODEL_PATH` and `IOTGUARD_FREEZE_PATH` for another location. The database and reports live under `backend/app/db/`.

## Run backend tests

In a Windows PowerShell window at the ZIP root, with backend dependencies installed, run the test suite.

```powershell
.\backend\.venv\Scripts\python.exe -m pytest backend/tests -q
```
