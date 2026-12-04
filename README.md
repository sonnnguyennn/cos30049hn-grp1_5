# IoTGuard

IoTGuard classifies IoT traffic from structured features. N-BaIoT is the primary dataset. Bot-IoT supports separate experiments.

| Area | Start here |
| --- | --- |
| FastAPI service | [Backend setup](backend/README.md) |
| Next.js dashboard | [Frontend setup](frontend/README.md) |
| Model, datasets and experiments | [ML setup](ml/README.md) and [current status](ml/docs/current-status.md) |
| Cross-component changes | [Repository layout](docs/repository-layout.md) and [Git tracking policy](docs/git-tracking.md) |

## Run the application

Start the backend and frontend in separate terminals, then open the [dashboard](http://localhost:3000/dashboard). The frontend calls the backend at `http://127.0.0.1:8000` by default.

Manual Analysis uploads a CSV or JSON file to `POST /predict`. It requires 115 pre-extracted features in the frozen order. Use the [upload guide](docs/csv-upload-api-guide.md) for a quick check and the [response contract](docs/analysis-response.md) for report fields.

Each successful upload saves an analysis summary and full JSON report. Recent Activities lists saved runs and lets you export their reports. The dashboard shows the two latest analyses.

Open **Prediction → Replay monitoring** to start a session for Pi predictions. The [Pi replay runbook](docs/pi-replay-sender.md) covers the sender, repeat delivery and verification. The [live monitoring contract](docs/live-api-contract.md) defines the API and retry rules.

The release package also contains `IoTGuard_Primary_XGBoost_Handoff.zip` (SHA-256 `6ff11f67d25c75822b51936cfa22a7746b6a28ed7f2cc4de7b39cfee89ed6d77`), which holds the three validated input rows the Pi sender replays. `SOURCE_COMMIT.txt` records the full Git commit the package was built from.

The [A2 classifier handoff](ml/docs/handoffs/A2_CLASSIFIER_EVALUATION.md) records the accepted model and evaluation.
