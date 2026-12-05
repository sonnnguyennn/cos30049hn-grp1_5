"""Build the A3 web and Pi submission ZIP from committed source and the A2 fixture ZIP."""

from __future__ import annotations

import argparse
import hashlib
import io
import json
import posixpath
import re
import subprocess
from pathlib import Path
from urllib.parse import quote, unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
MODEL_SOURCE = "ml/experiments/xgb_frac1_seed42_lr01/model.json"
FREEZE_SOURCE = "ml/artifacts/manifests/primary_model_freeze_20261105.json"
RELEASE_RECEIPT = "ml/artifacts/manifests/primary_inference_handoff_release_20261105.json"
VALIDATION_30_SHA256 = "e73285bec9f22edbbe92154d7859c562508c50c366304d120780e64016aada34"
GITHUB_SOURCE = "https://github.com/sonnnguyennn/cos30049hn-grp1_5/blob"
MARKDOWN_LINK = re.compile(r"(\]\()([^()\s]+)(\))")
SOURCE_PATHS = (
    "README.md",
    "Start IoTGuard.cmd",
    "start-pi.sh",
    "backend",
    "frontend",
    "docs/analysis-response.md",
    "docs/api-and-install-guide.md",
    "docs/csv-upload-api-guide.md",
    "docs/live-api-contract.md",
    "docs/pi-replay-sender.md",
    "scripts/pi_replay_sender.py",
    "scripts/pi_service.py",
    "scripts/start_windows.py",
)
REQUIRED_RELEASE_FILES = {
    "Start IoTGuard.cmd", "start-pi.sh", "scripts/start_windows.py", "scripts/pi_service.py",
    "scripts/pi_replay_sender.py", "backend/app/predictor.py", "backend/pyproject.toml",
    "frontend/package.json", "frontend/pnpm-lock.yaml",
    "backend/model/model.json", "backend/model/freeze.json", "backend/model/pi-requirements.txt",
    "backend/model/replay-input.json", "backend/model/replay-expected.json",
    "backend/examples/predict_input.csv", "backend/examples/predict_input.json", "SOURCE_COMMIT.txt",
}


def git(*args: str) -> bytes:
    return subprocess.check_output(["git", *args], cwd=ROOT)


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def portable_links(commit: str, entries: dict[str, bytes]) -> None:
    source_files = set(git("ls-tree", "-r", "--name-only", "-z", commit).decode().split("\0"))

    def rewrite(match: re.Match[str]) -> str:
        link = urlsplit(match[2])
        if not link.path or link.scheme or link.netloc:
            return match[0]
        parent = posixpath.dirname(name)
        target = posixpath.normpath(posixpath.join(parent, unquote(link.path)))
        if target in entries:
            return match[0]
        if name == "README.md" or target in REQUIRED_RELEASE_FILES:
            raise ValueError(f"Required ZIP link is missing in {name}: {match[2]}")
        if target == FREEZE_SOURCE:
            destination = posixpath.relpath("backend/model/freeze.json", parent or ".")
        elif target in source_files:
            destination = f"{GITHUB_SOURCE}/{commit}/{quote(target)}"
        else:
            raise ValueError(f"Broken documentation link in {name}: {match[2]}")
        suffix = (f"?{link.query}" if link.query else "") + (f"#{link.fragment}" if link.fragment else "")
        return f"{match[1]}{destination}{suffix}{match[3]}"

    for name, data in entries.items():
        if name.endswith(".md"):
            entries[name] = MARKDOWN_LINK.sub(rewrite, data.decode("utf-8")).encode("utf-8")


def release_entries(ref: str, handoff: Path, validation_30: Path | None = None) -> tuple[str, dict[str, bytes]]:
    commit = git("rev-parse", "--verify", f"{ref}^{{commit}}").decode().strip()
    model = git("show", f"{commit}:{MODEL_SOURCE}")
    freeze = git("show", f"{commit}:{FREEZE_SOURCE}")
    receipt = json.loads(git("show", f"{commit}:{RELEASE_RECEIPT}"))
    handoff_bytes = handoff.read_bytes()

    if (len(handoff_bytes), sha256(handoff_bytes)) != (
        receipt["zip"]["bytes"], receipt["zip"]["sha256"],
    ):
        raise ValueError("The A2 handoff ZIP does not match its pinned release receipt")
    if sha256(model) != json.loads(freeze)["model"]["sha256"]:
        raise ValueError("The committed model does not match its freeze manifest")

    source_zip = git("archive", "--format=zip", commit, "--", *SOURCE_PATHS)
    with ZipFile(io.BytesIO(source_zip)) as source:
        entries = {item.filename: source.read(item) for item in source.infolist()
                   if not item.is_dir()}

    with ZipFile(io.BytesIO(handoff_bytes)) as bundle:
        replay_input = bundle.read("example_input.json")
        replay_expected = bundle.read("example_expected.json")
        requirements = bundle.read("requirements.txt").replace(b"xgboost==", b"xgboost-cpu==")

    entries.update({
        "backend/model/model.json": model,
        "backend/model/freeze.json": freeze,
        "backend/model/replay-input.json": replay_input,
        "backend/model/replay-expected.json": replay_expected,
        "backend/model/pi-requirements.txt": requirements,
        "IoTGuard_Primary_XGBoost_Handoff.zip": handoff_bytes,
        "SOURCE_COMMIT.txt": (commit + "\n").encode("ascii"),
    })
    if validation_30:
        fixture = validation_30.read_bytes()
        if sha256(fixture) != VALIDATION_30_SHA256:
            raise ValueError("The 30-row fixture does not match the approved VALIDATION export")
        entries["backend/model/validation-30.json"] = fixture
    if missing := REQUIRED_RELEASE_FILES - entries.keys():
        raise ValueError(f"Required ZIP files are missing: {', '.join(sorted(missing))}")
    portable_links(commit, entries)
    return commit, entries


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD", help="Git revision to package")
    parser.add_argument("--a2-handoff", type=Path, required=True, help="Original A2 inference ZIP")
    parser.add_argument("--validation-30", type=Path, help="Approved 30-row VALIDATION JSON for the Pi benchmark")
    parser.add_argument("--output", type=Path, required=True, help="New submission ZIP path")
    args = parser.parse_args()
    commit, entries = release_entries(args.ref, args.a2_handoff, args.validation_30)
    with args.output.open("xb") as output:
        try:
            with ZipFile(output, "w", compression=ZIP_DEFLATED, compresslevel=9) as archive:
                for name, data in sorted(entries.items()):
                    info = ZipInfo(name)
                    info.external_attr = 0o100644 << 16
                    archive.writestr(info, data, compress_type=ZIP_DEFLATED, compresslevel=9)
        except Exception:
            output.close()
            args.output.unlink()
            raise
    print(f"Source commit: {commit}")
    print(f"SHA-256: {sha256(args.output.read_bytes())}")
    print(f"ZIP: {args.output}")


if __name__ == "__main__":
    main()
