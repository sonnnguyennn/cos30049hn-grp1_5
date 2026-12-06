"""Prepare and run the extracted IoTGuard submission on Windows."""

import hashlib
import os
import shutil
import socket
import subprocess
import sys
import time
from pathlib import Path
from urllib.error import URLError
from urllib.request import ProxyHandler, build_opener
import webbrowser

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
HTTP = build_opener(ProxyHandler({}))


def choose_port(preferred):
    for port in range(preferred, preferred + 10):
        with socket.socket() as sock:
            sock.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
            try:
                sock.bind(("127.0.0.1", port))
            except OSError:
                continue
            return port
    raise RuntimeError(f"No free local port in {preferred}–{preferred + 9}.")


def prepare(marker, manifests, command, cwd, *, inputs_present=True):
    digest = hashlib.sha256()
    for manifest in manifests:
        digest.update(manifest.read_bytes())
    fingerprint = digest.hexdigest()
    if inputs_present and marker.is_file() and marker.read_text() == fingerprint:
        return
    subprocess.run(command, cwd=cwd, check=True)
    marker.write_text(fingerprint)


def wait_for(url, services):
    deadline = time.monotonic() + 90
    while time.monotonic() < deadline:
        for name, process in services:
            if process.poll() is not None:
                raise RuntimeError(
                    f"{name} exited with code {process.returncode}. See its output above."
                )
        try:
            with HTTP.open(url, timeout=3) as response:
                if response.status == 200:
                    return
        except (URLError, TimeoutError):
            time.sleep(0.4)
    raise RuntimeError(f"The service at {url} did not become ready. See its output above.")


def main():
    node = shutil.which("node.exe")
    if not node:
        raise RuntimeError("Install Node.js 20.9 or newer and open this file again.")
    version = subprocess.check_output([node, "-p", "process.versions.node"], text=True).strip()
    if tuple(map(int, version.split(".")[:2])) < (20, 9):
        raise RuntimeError("Update Node.js to 20.9 or newer and open this file again.")
    if not shutil.which("pnpm"):
        raise RuntimeError("Install pnpm and open this file again.")

    paths = {
        "IOTGUARD_MODEL_PATH": ROOT / "backend/model/model.json",
        "IOTGUARD_FREEZE_PATH": ROOT / "backend/model/freeze.json",
    }
    for value in paths.values():
        if not value.is_file():
            raise RuntimeError(
                f"Missing {value.relative_to(ROOT)}. Extract the full submission ZIP again."
            )
    print("Preparing IoTGuard. The first run downloads dependencies.", flush=True)
    venv = ROOT / "backend/.venv"
    python = venv / "Scripts/python.exe"
    if not python.is_file():
        subprocess.run([sys.executable, "-m", "venv", str(venv)], check=True)
    prepare(
        venv / ".iotguard-install",
        [ROOT / "backend/pyproject.toml"],
        [str(python), "-m", "pip", "install", "-e", "backend"],
        ROOT,
    )
    next_js = FRONTEND / "node_modules/next/dist/bin/next"
    prepare(
        FRONTEND / ".iotguard-install",
        [FRONTEND / "package.json", FRONTEND / "pnpm-lock.yaml"],
        ["cmd.exe", "/d", "/c", "pnpm", "install", "--frozen-lockfile"],
        FRONTEND,
        inputs_present=next_js.is_file(),
    )

    api_port, web_port = choose_port(8000), choose_port(3000)
    api = f"http://127.0.0.1:{api_port}"
    web = f"http://127.0.0.1:{web_port}"
    env = os.environ.copy()
    env.update({key: str(value) for key, value in paths.items()})
    env["NEXT_PUBLIC_API_URL"] = api
    env["IOTGUARD_WEB_ORIGIN"] = web
    services = []
    try:
        services.append(
            (
                "Backend",
                subprocess.Popen(
                    [
                        str(python),
                        "-B",
                        "-m",
                        "uvicorn",
                        "backend.app.main:app",
                        "--host",
                        "127.0.0.1",
                        "--port",
                        str(api_port),
                        "--workers",
                        "1",
                        "--no-proxy-headers",
                    ],
                    cwd=ROOT,
                    env=env,
                ),
            )
        )
        wait_for(api + "/model/info", services)
        services.append(
            (
                "Frontend",
                subprocess.Popen(
                    [node, str(next_js), "dev", "--hostname", "127.0.0.1", "--port", str(web_port)],
                    cwd=FRONTEND,
                    env=env,
                ),
            )
        )
        wait_for(web + "/dashboard", services)
        print(f"IoTGuard is ready at {web} (API {api}). Press Ctrl+C here to stop it.", flush=True)
        webbrowser.open(web)
        while all(process.poll() is None for _, process in services):
            time.sleep(0.5)
        raise RuntimeError("An IoTGuard service stopped. See its output above.")
    except KeyboardInterrupt:
        print("\nStopping IoTGuard.", flush=True)
    finally:
        for _, process in reversed(services):
            if process.poll() is None:
                subprocess.run(
                    ["taskkill.exe", "/PID", str(process.pid), "/T", "/F"],
                    stdout=subprocess.DEVNULL,
                    stderr=subprocess.DEVNULL,
                )


if __name__ == "__main__":
    try:
        main()
    except (OSError, RuntimeError, subprocess.CalledProcessError) as error:
        print(f"IoTGuard could not start. {error}", file=sys.stderr)
        sys.exit(1)
