# IoTGuard

IoTGuard classifies IoT traffic from structured features. N-BaIoT is the primary dataset. Bot-IoT supports separate experiments.

| Area | Start here |
| --- | --- |
| FastAPI service | [Backend setup](backend/README.md) |
| Next.js dashboard | [Frontend setup](frontend/README.md) |
| Model, datasets and experiments | [ML setup](ml/README.md) and [current status](ml/docs/current-status.md) |
| Cross-component changes | [Repository layout](docs/repository-layout.md) and [Git tracking policy](docs/git-tracking.md) |

## Install and run the A3 submission ZIP on Windows

Extract the ZIP into an empty directory. Open PowerShell at the root containing
`SOURCE_COMMIT.txt`, `backend/` and `frontend/`. The frozen model and manifest
are packaged as `backend/model/model.json` and `backend/model/freeze.json`.

Install the backend into a new Python 3.12 environment. Keep this terminal open
while the backend is serving requests. Run every command from the extracted root.

```powershell
# Create the virtual environment: run ONE of these two lines
py -3.12 -m venv .\backend\.venv
python -m venv .\backend\.venv

# Then run the rest
$py = '.\backend\.venv\Scripts\python.exe'
& $py -m pip install -e .\backend
$env:IOTGUARD_MODEL_PATH = (Resolve-Path '.\backend\model\model.json').Path
$env:IOTGUARD_FREEZE_PATH = (Resolve-Path '.\backend\model\freeze.json').Path
& $py -B -m uvicorn backend.app.main:app --host 127.0.0.1 --port 8000 --workers 1 --no-proxy-headers
```

Open [model info](http://127.0.0.1:8000/model/info) and check the model SHA-256 and
115 features. From a separate PowerShell at the extracted root, upload the sample
and check that the response reports 3 rows, 2 benign and 1 malicious.

```powershell
curl.exe --fail-with-body -F "file=@backend/examples/predict_input.csv" http://127.0.0.1:8000/predict
cd frontend
pnpm install --frozen-lockfile
$env:NEXT_PUBLIC_API_URL = 'http://127.0.0.1:8000'
pnpm dev --hostname localhost --port 3000
```

Open [Manual Analysis](http://localhost:3000/dashboard/prediction/manual-analysis).
For Replay from a physical Pi, run the backend with one worker bound to the
laptop's lab LAN or Tailscale IPv4 address. Set the frontend's
`NEXT_PUBLIC_API_URL` to that same backend URL before starting or building it.
Start a replay session in the browser, copy its ID and follow the
[Pi runbook](docs/pi-replay-sender.md). The A2 inference ZIP at the extracted root
contains the three VALIDATION vectors and their expected predictions.

To rebuild the package from Git, run the command below from the repository root
and supply the verified A2 handoff ZIP and a new output path outside the checkout.

```powershell
# Use whichever of these works on your machine:
python .\scripts\build_a3_submission.py --ref HEAD --a2-handoff 'C:\path\IoTGuard_Primary_XGBoost_Handoff.zip' --output 'C:\path\IoTGuard_A3.zip'
py -3.12 .\scripts\build_a3_submission.py --ref HEAD --a2-handoff 'C:\path\IoTGuard_Primary_XGBoost_Handoff.zip' --output 'C:\path\IoTGuard_A3.zip'
```

## Run the application

Start the backend and frontend in separate terminals, then open the [dashboard](http://localhost:3000/dashboard). The frontend calls the backend at `http://127.0.0.1:8000` by default.

Manual Analysis uploads a CSV or JSON file to `POST /predict`. It requires 115 pre-extracted features in the frozen order. Use the [upload guide](docs/csv-upload-api-guide.md) for a quick check and the [response contract](docs/analysis-response.md) for report fields.

Each successful upload saves an analysis summary and full JSON report. Recent Activities lists saved runs and lets you export their reports. The dashboard shows the two latest analyses.

Open **Prediction → Replay monitoring** to start a session for Pi predictions. The [Pi replay runbook](docs/pi-replay-sender.md) covers the sender, repeat delivery and verification. The [live monitoring contract](docs/live-api-contract.md) defines the API and retry rules.

The release package also contains `IoTGuard_Primary_XGBoost_Handoff.zip` (SHA-256 `6ff11f67d25c75822b51936cfa22a7746b6a28ed7f2cc4de7b39cfee89ed6d77`), which holds the three validated input rows the Pi sender replays. `SOURCE_COMMIT.txt` records the full Git commit the package was built from.

The [A2 classifier handoff](ml/docs/handoffs/A2_CLASSIFIER_EVALUATION.md) records the accepted model and evaluation.
