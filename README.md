# IoTGuard A3

IoTGuard uses a frozen N-BaIoT XGBoost model to classify saved network records as benign or malicious. Each record contains 115 precomputed traffic features in model order.

## Run on Windows

1. Install Python 3.12 with the Windows Python launcher, Node.js 24 or 25, and pnpm 11. See the installers in [References](#references). The first installation needs internet access.
2. Extract the ZIP into a new folder. The ZIP root contains [SOURCE_COMMIT.txt](SOURCE_COMMIT.txt), `backend/` and `frontend/`.
3. Open two Windows PowerShell windows. In both, replace the example path with your ZIP root and run:

   ```powershell
   Set-Location -LiteralPath 'C:\Downloads\IoTGuard A3'
   ```

4. In the first window, [install the backend](backend/README.md#first-time-setup-on-windows), then [start it](backend/README.md#start-or-restart-the-backend) on port 8000.
5. In the second window, [install the frontend](frontend/README.md#first-time-setup-on-windows), then [start it](frontend/README.md#start-or-restart-the-frontend) on port 3000. Keep both windows open.
6. Open [the dashboard](http://127.0.0.1:3000/dashboard) and select **Prediction → Manual analysis**. Choose [predict_input.csv](backend/examples/predict_input.csv), click **Run analysis**, and repeat with [predict_input.json](backend/examples/predict_input.json). Both samples contain the same three records and should show 115 features, 2 benign and 1 malicious.
7. To stop, press **Ctrl+C** in both windows. To run again, start the backend and then the frontend using the same environments.

## Connect the Pi

For **Replay monitoring** and **Edge Benchmark**, follow the [Pi setup and pairing guide](docs/pi-replay-sender.md) with the same ZIP on both devices. You can use **Manual analysis** with the laptop alone.

## Data and API

- [Upload formats and sample files](docs/csv-upload-api-guide.md)
- [API guide](docs/api-and-install-guide.md)
- [Live API contract](docs/live-api-contract.md)
- [A2 model reference archive](IoTGuard_Primary_XGBoost_Handoff.zip) with the model documentation, feature contract, sample records and reference predictions

## References

[Python downloads](https://www.python.org/downloads/) · [Node.js downloads](https://nodejs.org/en/download) · [pnpm installation](https://pnpm.io/installation)
