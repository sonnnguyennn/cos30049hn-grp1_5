"""Persist analysis summaries in SQLite and complete reports as separate JSON files."""

import json
import sqlite3
from contextlib import closing
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

DB_PATH = Path(__file__).resolve().parent / "db" / "traffic.db"
REPORT_DIR = DB_PATH.parent / "reports"
SCHEMA = Path(__file__).with_name("schema.sql")


def init_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    REPORT_DIR.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(DB_PATH, timeout=10)) as db:
        db.executescript("BEGIN IMMEDIATE;\n" + SCHEMA.read_text(encoding="utf-8") + "\nCOMMIT;")


def save_analysis(report):
    """Only publish a history row after its complete report has been written."""
    summary = report["summary"]
    created_at = datetime.now(UTC).isoformat()
    filename = f"{uuid4().hex}.json"
    report_path = REPORT_DIR / filename
    temporary_path = report_path.with_suffix(".tmp")
    try:
        with temporary_path.open("x", encoding="utf-8") as stream:
            json.dump(report, stream, ensure_ascii=False, allow_nan=False)
            stream.write("\n")
        temporary_path.replace(report_path)
        with closing(sqlite3.connect(DB_PATH, timeout=10)) as db:
            cursor = db.execute(
                """INSERT INTO analyses
                   (created_at, file_name, mode, rows, benign, malicious, model_id,
                    processing_ms, summary_json, report_filename)
                   VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)""",
                (
                    created_at,
                    summary["file_name"],
                    summary["mode"],
                    summary["rows"],
                    summary["benign"],
                    summary["malicious"],
                    summary["model"]["id"],
                    summary["processing_ms"],
                    json.dumps(summary, allow_nan=False),
                    filename,
                ),
            )
            db.commit()
            return cursor.lastrowid
    except Exception:
        report_path.unlink(missing_ok=True)
        raise
    finally:
        temporary_path.unlink(missing_ok=True)


def list_analyses(limit=10, offset=0):
    with closing(sqlite3.connect(DB_PATH, timeout=10)) as db:
        db.row_factory = sqlite3.Row
        total = db.execute("SELECT COUNT(*) FROM analyses").fetchone()[0]
        rows = db.execute(
            "SELECT id, created_at, summary_json FROM analyses ORDER BY id DESC LIMIT ? OFFSET ?",
            (limit, offset),
        ).fetchall()
    return {
        "items": [
            {
                "id": row["id"],
                "created_at": row["created_at"],
                "summary": json.loads(row["summary_json"]),
            }
            for row in rows
        ],
        "total": total,
    }


def get_report(analysis_id):
    with closing(sqlite3.connect(DB_PATH, timeout=10)) as db:
        row = db.execute(
            "SELECT report_filename FROM analyses WHERE id = ?", (analysis_id,)
        ).fetchone()
    if row is None:
        return None
    path = (REPORT_DIR / row[0]).resolve()
    if path.parent != REPORT_DIR.resolve() or not path.is_file():
        return None
    return path
