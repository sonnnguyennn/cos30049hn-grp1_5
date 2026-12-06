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
from urllib.parse import unquote, urlsplit
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

ROOT = Path(__file__).resolve().parents[1]
MODEL_SOURCE = "ml/experiments/xgb_frac1_seed42_lr01/model.json"
FREEZE_SOURCE = "ml/artifacts/manifests/primary_model_freeze_20261105.json"
RELEASE_RECEIPT = "ml/artifacts/manifests/primary_inference_handoff_release_20261105.json"
VALIDATION_30_SHA256 = "e73285bec9f22edbbe92154d7859c562508c50c366304d120780e64016aada34"
MARKDOWN_LINK = re.compile(r"\]\(([^()\s]+)\)")
MARKDOWN_HEADING = re.compile(r"^#{1,6} +(.+?) *#* *$", re.MULTILINE)
SOURCE_PATHS = (
    "README.md",
    "backend",
    "frontend",
    "docs/analysis-response.md",
    "docs/api-and-install-guide.md",
    "docs/csv-upload-api-guide.md",
    "docs/live-api-contract.md",
    "docs/pi-replay-sender.md",
    "scripts/pi_replay_sender.py",
    "scripts/pi_service.py",
)
DEVELOPMENT_ONLY_FILES = {"frontend/AGENTS.md"}
REQUIRED_RELEASE_FILES = {
    "scripts/pi_service.py",
    "scripts/pi_replay_sender.py",
    "backend/app/predictor.py",
    "backend/pyproject.toml",
    "frontend/package.json",
    "frontend/pnpm-lock.yaml",
    "backend/model/model.json",
    "backend/model/freeze.json",
    "backend/model/pi-requirements.txt",
    "backend/model/replay-input.json",
    "backend/model/replay-expected.json",
    "backend/model/validation-30.json",
    "backend/examples/predict_input.csv",
    "backend/examples/predict_input.json",
}


def git(*args: str) -> bytes:
    return subprocess.check_output(["git", *args], cwd=ROOT)


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def validate_links(entries: dict[str, bytes]) -> tuple[int, int]:
    files_checked = anchors_checked = 0
    for name, data in entries.items():
        if not name.endswith(".md"):
            continue
        for href in MARKDOWN_LINK.findall(data.decode("utf-8")):
            link = urlsplit(href)
            if link.scheme or link.netloc:
                continue
            target = (
                name
                if not link.path
                else posixpath.normpath(posixpath.join(posixpath.dirname(name), unquote(link.path)))
            )
            if target not in entries:
                raise ValueError(f"Broken documentation link in {name}: {href}")
            files_checked += 1
            if link.fragment and target.endswith(".md"):
                headings = MARKDOWN_HEADING.findall(entries[target].decode("utf-8"))
                anchors = {
                    re.sub(r"[^\w -]", "", heading.lower()).replace(" ", "-")
                    for heading in headings
                }
                if unquote(link.fragment) not in anchors:
                    raise ValueError(f"Broken documentation anchor in {name}: {href}")
                anchors_checked += 1
    return files_checked, anchors_checked


def release_entries(ref: str, handoff: Path, validation_30: Path) -> tuple[str, dict[str, bytes]]:
    commit = git("rev-parse", "--verify", f"{ref}^{{commit}}").decode().strip()
    model = git("show", f"{commit}:{MODEL_SOURCE}")
    freeze = git("show", f"{commit}:{FREEZE_SOURCE}")
    receipt = json.loads(git("show", f"{commit}:{RELEASE_RECEIPT}"))
    handoff_bytes = handoff.read_bytes()

    if (len(handoff_bytes), sha256(handoff_bytes)) != (
        receipt["zip"]["bytes"],
        receipt["zip"]["sha256"],
    ):
        raise ValueError("The A2 handoff ZIP does not match its pinned release receipt")
    if sha256(model) != json.loads(freeze)["model"]["sha256"]:
        raise ValueError("The committed model does not match its freeze manifest")

    source_zip = git("archive", "--format=zip", commit, "--", *SOURCE_PATHS)
    with ZipFile(io.BytesIO(source_zip)) as source:
        entries = {
            item.filename: source.read(item)
            for item in source.infolist()
            if not item.is_dir() and item.filename not in DEVELOPMENT_ONLY_FILES
        }

    with ZipFile(io.BytesIO(handoff_bytes)) as bundle:
        replay_input = bundle.read("example_input.json")
        replay_expected = bundle.read("example_expected.json")
        requirements = bundle.read("requirements.txt").replace(b"xgboost==", b"xgboost-cpu==")

    entries.update(
        {
            "backend/model/model.json": model,
            "backend/model/freeze.json": freeze,
            "backend/model/replay-input.json": replay_input,
            "backend/model/replay-expected.json": replay_expected,
            "backend/model/pi-requirements.txt": requirements,
        }
    )
    fixture = validation_30.read_bytes()
    if sha256(fixture) != VALIDATION_30_SHA256:
        raise ValueError("The 30-row fixture does not match the approved VALIDATION export")
    entries["backend/model/validation-30.json"] = fixture
    if missing := REQUIRED_RELEASE_FILES - entries.keys():
        raise ValueError(f"Required ZIP files are missing: {', '.join(sorted(missing))}")
    return commit, entries


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD", help="Git revision to package")
    parser.add_argument("--a2-handoff", type=Path, required=True, help="Original A2 inference ZIP")
    parser.add_argument(
        "--validation-30",
        type=Path,
        required=True,
        help="Approved VALIDATION JSON for Replay and Benchmark",
    )
    parser.add_argument("--output", type=Path, required=True, help="New submission ZIP path")
    args = parser.parse_args()
    commit, entries = release_entries(args.ref, args.a2_handoff, args.validation_30)
    links, anchors = validate_links(entries)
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
    print(f"Verified {links} relative links, including {anchors} Markdown anchors")
    print(f"SHA-256: {sha256(args.output.read_bytes())}")
    print(f"ZIP: {args.output}")


if __name__ == "__main__":
    main()
