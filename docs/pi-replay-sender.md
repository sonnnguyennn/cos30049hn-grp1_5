# Set up Raspberry Pi for Replay and Benchmark

Use a Raspberry Pi 4 with a 64-bit OS and Python 3.13 with `venv`. Keep the same IoTGuard ZIP on the laptop and Pi. The first installation requires internet access.

## First-time setup

1. Install Tailscale on the laptop and Pi using the [quickstart](#references). Sign both into the same Tailscale network (tailnet). If the tailnet restricts access, ask its administrator to allow the laptop to reach the Pi on TCP port 8765.
2. Copy the same ZIP to the Pi. In the Pi's file manager, extract it into a new folder. For a Pi without a desktop, run the following in a **Pi terminal** from any directory. Replace the example ZIP path and choose a new destination. On Raspberry Pi OS or Debian, install the `unzip` package if the command is unavailable.

   ```bash
   unzip "$HOME/Downloads/IoTGuard_A3.zip" -d "$HOME/Downloads/IoTGuard A3"
   ```

3. In the **Pi terminal**, go to the extracted folder containing `SOURCE_COMMIT.txt`. Replace the example path with your extraction folder.

   ```bash
   cd "$HOME/Downloads/IoTGuard A3"
   ```

4. On the **Pi**, at the ZIP root, check the architecture. The Raspberry Pi 4 ARM64 setup reports `aarch64`.

   ```bash
   uname -m
   ```

5. On the **Pi**, at the ZIP root, check the Python version. The ARM64 installation uses Python 3.13.

   ```bash
   python3 --version
   ```

6. On the **Pi**, at the ZIP root, create the virtual environment. If Python reports that `ensurepip` is unavailable, install your OS package for Python 3's `venv` module and retry.

   ```bash
   python3 -m venv backend/.venv
   ```

7. On the **Pi**, at the ZIP root, install the CPU inference dependencies. Wait for pip to finish.

   ```bash
   backend/.venv/bin/python -m pip install --no-cache-dir -r backend/model/pi-requirements.txt
   ```

## Start or restart the Pi service

1. On the **Pi**, at the ZIP root, get your Pi's Tailscale IPv4 address. If no address appears, sign the Pi into your tailnet.

   ```bash
   tailscale ip -4
   ```

2. On the **Pi**, from the same directory, run the service. Replace `PI_TAILSCALE_IP` with the IPv4 address above. The terminal prints **Pi Tailscale address** and a **Pairing code**. Keep this terminal open. Press **Ctrl+C** here to stop the Pi service.

   ```bash
   backend/.venv/bin/python scripts/pi_service.py PI_TAILSCALE_IP
   ```

3. In a **Windows PowerShell window** in any directory, test TCP after starting the Pi service. Replace `PI_TAILSCALE_IP` with the same address. Expect `TcpTestSucceeded : True`.

   ```powershell
   Test-NetConnection -ComputerName PI_TAILSCALE_IP -Port 8765
   ```

4. On the **laptop**, open [the dashboard](http://127.0.0.1:3000/dashboard). Under **Prediction → Replay monitoring** or **Edge Benchmark**, use **Connect Pi** to enter the address and code from the Pi terminal, then click **Pair device**. The card should show **Model hash verified**. The two pages share the pairing.

| Symptom | Action |
| --- | --- |
| TCP test fails or the dashboard cannot reach the Pi | Check that the service is running, both devices are on the same tailnet, and its access rules and the Pi firewall allow TCP 8765. |
| The Pi rejects the pairing code | A restart generates a fresh code. Enter the latest code in **Connect Pi**. |
| Model hash differs or the 30-row Replay fixture is unavailable | Compare `SOURCE_COMMIT.txt` on both devices. Extract the same complete ZIP on each, then restart and pair again. |

## Replay and Benchmark

- In **Replay monitoring**, choose **Start replay**. The Pi classifies the [30 saved VALIDATION records](../backend/model/validation-30.json) once. The dashboard receives about one event per second and shows progress from **0/30** to **30/30** and **Completed**. **Replay time** is when the backend releases each prediction. Refreshing the tab restores the session while the backend is running. **Stop replay** freezes the count and keeps the rows already shown.
- In **Edge Benchmark**, choose **Run benchmark**. Look for batch sizes 1, 3 and 30 when the Pi has the approved 30-row fixture.
- For the three-row smoke test, call `POST /pi/replay` in [Swagger](http://127.0.0.1:8000/docs) with `{"source_name":"smoke"}` and omit the `paced` query option. Use [replay-input.json](../backend/model/replay-input.json) and [replay-expected.json](../backend/model/replay-expected.json) to compare the three rows. While the smoke session is active, call `POST /pi/replay/{id}` with its session ID to request the batch from the Pi again. Expect `accepted: 0` and `duplicates: 3`. See the [Live API contract](live-api-contract.md) for cursor reads and error codes.

## References

[Tailscale quickstart](https://tailscale.com/docs/how-to/quickstart) · [Tailscale access rules](https://tailscale.com/docs/features/access-control) · [Standalone sender for API integration](../scripts/pi_replay_sender.py)
