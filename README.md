# IoTGuard A3

IoTGuard uses the frozen N-BaIoT XGBoost model to classify saved network records as benign or malicious. Each record contains 115 extracted traffic statistics in the model's fixed feature order.

## Run on Windows

1. Install Python 3.12 with the Windows Python launcher, Node.js 24 or 25, and pnpm 11. See the installers in [References](#references). The first installation needs internet access.
2. Extract the ZIP into a new folder. Locate the folder containing [SOURCE_COMMIT.txt](SOURCE_COMMIT.txt), `backend`, and `frontend`. This is the ZIP root.
3. Open two PowerShell windows. In each window, replace the example path with your ZIP root and run this command.

   ```powershell
   Set-Location -LiteralPath 'C:\Downloads\IoTGuard A3'
   ```

4. Use the first window for the API. Follow [Install the backend](backend/README.md#first-time-setup-on-windows), then [Start the backend](backend/README.md#start-or-restart-the-backend). Leave the window open.
5. Use the second window for the dashboard. Follow [Install the frontend](frontend/README.md#first-time-setup-on-windows), then [Start the frontend](frontend/README.md#start-or-restart-the-frontend). Leave the window open.
6. Open [the dashboard](http://127.0.0.1:3000/dashboard) and select **Prediction → Manual analysis**. Upload [predict_input.csv](backend/examples/predict_input.csv) and click **Run analysis**. Repeat with [predict_input.json](backend/examples/predict_input.json). Both files contain the same three synthetic rows. Each result should show 3 records, 115 features, 2 benign and 1 malicious.
7. To shut down, press **Ctrl+C** in the frontend window, then in the backend window. To restart, follow the start steps in the same order as above. Keep the virtual environment and installed frontend dependencies.

## Connect the Pi

Follow the [Pi setup and pairing guide](docs/pi-replay-sender.md) using your own laptop, Pi and the same ZIP. After pairing, use **Replay monitoring** to see 30 saved VALIDATION predictions appear one at a time. Open **Edge Benchmark** to measure inference on the connected Pi.

## Data and API

- [Upload formats and sample files](docs/csv-upload-api-guide.md)
- [API guide](docs/api-and-install-guide.md)
- [Live API contract](docs/live-api-contract.md)

## References

[Python downloads](https://www.python.org/downloads/) · [Node.js downloads](https://nodejs.org/en/download) · [pnpm installation](https://pnpm.io/installation)
