#!/usr/bin/env bash
set -euo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")"

command -v tailscale >/dev/null || {
    echo "Tailscale is required on the Pi."
    exit 1
}
address="$(tailscale ip -4)"
[[ -n "$address" ]] || {
    echo "Connect the Pi to Tailscale before running this script."
    exit 1
}
python3 -c 'import sys; sys.exit(sys.version_info < (3, 11))' || {
    echo "Pi requires Python 3.11 or newer."
    exit 1
}
requirements=backend/model/pi-requirements.txt
[[ -f "$requirements" ]] || {
    echo "Extract the full submission ZIP on the Pi."
    exit 1
}
if [[ ! -x .pi-venv/bin/python ]]; then
    python3 -m venv .pi-venv
fi
fingerprint="$(sha256sum "$requirements" | cut -d ' ' -f 1)"
if [[ "$(cat .pi-venv/.iotguard-install 2>/dev/null || true)" != "$fingerprint" ]]; then
    .pi-venv/bin/python -m pip install -r "$requirements"
    printf '%s\n' "$fingerprint" > .pi-venv/.iotguard-install
fi
export IOTGUARD_MODEL_PATH="$PWD/backend/model/model.json"
export IOTGUARD_FREEZE_PATH="$PWD/backend/model/freeze.json"
exec .pi-venv/bin/python -B scripts/pi_service.py "$address"
