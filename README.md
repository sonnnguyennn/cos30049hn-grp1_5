# IoTGuard A3

IoTGuard classifies 115-feature IoT records as benign or malicious using the frozen N-BaIoT XGBoost model. The submission contains the model, sample files and launchers for Windows and Raspberry Pi.

## 1. Start on Windows

You need Python 3.12 or newer, Node.js 20.9 or newer, and pnpm. The tested Windows setup used Python 3.12, Node.js 25.1 and pnpm 11.25. The first launch needs internet access to download dependencies.

1. Extract the ZIP into an empty folder. Open the folder containing [SOURCE_COMMIT.txt](SOURCE_COMMIT.txt), `backend/` and `frontend/`.
2. Double-click [Start IoTGuard.cmd](Start%20IoTGuard.cmd) in File Explorer. Keep its window open. The launcher installs dependencies, loads the [model](backend/model/model.json) and [freeze manifest](backend/model/freeze.json), and opens the dashboard when both services are ready. It prints the web and API addresses it selected.
3. Open **Prediction → Manual analysis**. Upload the [CSV sample](backend/examples/predict_input.csv) and click **Run analysis**. Repeat with the [JSON sample](backend/examples/predict_input.json). Both should show 3 records, 115 features, 2 benign and 1 malicious.

Press Ctrl+C in the launcher window to stop IoTGuard. Open the same launcher to start it again.

## 2. Connect the Pi

The laptop and Pi need to be signed into the existing Tailscale network. The Pi needs Python 3.11 or newer with the `venv` module. The first Pi launch needs internet access to install the CPU inference libraries.

1. Copy and extract the same A3 ZIP on the Pi. Open a terminal in the extracted folder containing [start-pi.sh](start-pi.sh).
2. Run the command below and leave its terminal open. The service loads the model in the ZIP and prints its Tailscale address and a pairing code.

```bash
bash start-pi.sh
```

3. In the laptop dashboard, open **Prediction → Replay monitoring** or **Edge Benchmark**. Click **Connect Pi**, enter the printed **Pi Tailscale IPv4** and **Pairing code**, and click **Pair device**. The card shows the Pi name and **Model hash verified**. Both pages use this pairing. The browser and laptop backend stay on loopback.
4. If the Pi service restarts, use the new code printed by its terminal. If a request fails, check that the Pi service and Tailscale are running on both devices. The laptop connects to TCP port 8765 on the Pi's Tailscale address.

## 3. Replay and benchmark

- **Replay monitoring** · Click **Start replay**. IoTGuard creates a session and asks the Pi to predict the [three bundled VALIDATION rows](backend/model/replay-input.json). Expect **benign → malicious → benign**, and compare the scores with the [reference predictions](backend/model/replay-expected.json). **Resend batch** should raise Duplicates to 3 and leave Received at 3. Click **Stop replay** to freeze the session and keep its results visible.
- **Edge Benchmark** · Click **Run benchmark**. The table shows the Pi device, run time, batch sizes, call counts, p50/p95 in milliseconds per call and throughput in rows per second. It runs 600 timed calls and 30 warm-up calls per batch size. Batch sizes 1 and 3 use the bundled Replay rows. Batch size 30 appears when the Pi has the exact approved 30-row fixture. Timings cover the Pi predictor, input checks and DMatrix creation.

## Reference

[Backend](backend/README.md) · [Frontend](frontend/README.md) · [API](docs/api-and-install-guide.md) · [Upload formats](docs/csv-upload-api-guide.md) · [Replay protocol](docs/pi-replay-sender.md)

To rebuild from the Git checkout, run `python scripts/build_a3_submission.py --help`. The builder requires the signed-off A2 handoff archive. Use `--validation-30` with the approved `sample_input.json` to include the 30-row benchmark.
