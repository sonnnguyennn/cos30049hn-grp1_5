"""Persistence, schema migration and HTTP history tests using an isolated database."""

import json
import sqlite3
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from unittest.mock import patch

from fastapi.testclient import TestClient

from backend.app import analysis_store as store
from backend.app import main
from backend.app.analyze_csv import feature_names

from contextlib import closing


def sample_report(filename="traffic.json"):
    return {
        "schema_version": "traffic_analysis_v2",
        "model": "test-model",
        "summary": {
            "file_name": filename,
            "mode": "manual_analysis",
            "rows": 2,
            "features": 115,
            "benign": 1,
            "malicious": 1,
            "processing_ms": 4.2,
            "model": {"id": "test-model"},
            "preprocessor": {"name": "raw → float32"},
            "ground_truth": {"accuracy": None},
        },
        "results": [
            {"row": 1, "label": "benign", "ground_truth": None},
            {"row": 2, "label": "malicious", "ground_truth": "malicious"},
        ],
        "feature_stats": [{"feature": "weight", "min": 0, "max": 1, "mean": 0.5}],
    }


def api_report():
    path = Path(__file__).resolve().parents[1] / "examples" / "predict_success.json"
    return json.loads(path.read_text(encoding="utf-8"))


class AnalysisHistoryTests(unittest.TestCase):
    def setUp(self):
        temporary = tempfile.TemporaryDirectory()
        self.addCleanup(temporary.cleanup)
        self.root = Path(temporary.name)
        for name, value in (
            ("DB_PATH", self.root / "traffic.db"),
            ("REPORT_DIR", self.root / "reports"),
        ):
            patcher = patch.object(store, name, value)
            patcher.start()
            self.addCleanup(patcher.stop)
        self.client = self.enterContext(TestClient(main.app, raise_server_exceptions=False))

    def test_old_test_schema_removed_without_losing_analyses_on_restart(self):
        analysis_id = store.save_analysis(sample_report())
        with closing(sqlite3.connect(store.DB_PATH)) as db, db:
            db.execute("CREATE TABLE logs (message TEXT)")
            db.execute("INSERT INTO logs VALUES ('old testing event')")
        store.init_db()
        with closing(sqlite3.connect(store.DB_PATH)) as db:
            self.assertIsNone(
                db.execute("SELECT name FROM sqlite_master WHERE name = 'logs'").fetchone()
            )
        self.assertEqual(store.list_analyses()["items"][0]["id"], analysis_id)
        self.assertIsNotNone(store.get_report(analysis_id))

    def test_save_persists_full_summary_and_report(self):
        report = sample_report()
        analysis_id = store.save_analysis(report)
        history = store.list_analyses()
        self.assertEqual(history["total"], 1)
        self.assertEqual(history["items"][0]["summary"], report["summary"])
        saved = json.loads(store.get_report(analysis_id).read_text(encoding="utf-8"))
        self.assertEqual(saved, report)
        self.assertEqual(len(saved["results"]), 2)
        self.assertEqual(len(list(store.REPORT_DIR.iterdir())), 1)

    def test_repeated_filenames_are_separate_runs_newest_first(self):
        ids = [store.save_analysis(sample_report()) for _ in range(3)]
        newest = store.list_analyses(limit=2)
        self.assertEqual(newest["total"], 3)
        self.assertEqual([item["id"] for item in newest["items"]], ids[:0:-1])
        self.assertEqual(store.list_analyses(limit=2, offset=2)["items"][0]["id"], ids[0])
        self.assertEqual(len(list(store.REPORT_DIR.glob("*.json"))), 3)

    def test_serialization_failure_leaves_no_files_or_summary(self):
        report = sample_report()
        report["results"][0]["score"] = float("nan")
        with self.assertRaises(ValueError):
            store.save_analysis(report)
        self.assertEqual(store.list_analyses()["total"], 0)
        self.assertEqual(list(store.REPORT_DIR.iterdir()), [])

    def test_concurrent_runs_keep_distinct_reports(self):
        with ThreadPoolExecutor(max_workers=4) as pool:
            ids = list(pool.map(lambda _: store.save_analysis(sample_report()), range(8)))
        self.assertEqual(len(set(ids)), 8)
        self.assertEqual(store.list_analyses()["total"], 8)
        self.assertEqual(len(list(store.REPORT_DIR.glob("*.json"))), 8)
        self.assertTrue(all(store.get_report(analysis_id) is not None for analysis_id in ids))

    def test_database_failure_removes_written_report(self):
        with (
            patch.object(
                store.sqlite3, "connect", side_effect=sqlite3.OperationalError("disk full")
            ),
            self.assertRaises(sqlite3.OperationalError),
        ):
            store.save_analysis(sample_report())
        self.assertEqual(list(store.REPORT_DIR.iterdir()), [])
        self.assertEqual(store.list_analyses()["total"], 0)

    def test_predict_saves_every_success_and_download_matches_response(self):
        report = api_report()
        with patch.object(main, "analyze_file", return_value=report):
            for _ in range(2):
                response = self.client.post("/predict", files={"file": ("traffic.json", b"{}")})
                self.assertEqual(response.status_code, 200)
                self.assertEqual(response.json(), report)
        history = self.client.get("/analyses?limit=2").json()
        self.assertEqual(history["total"], 2)
        for run in history["items"]:
            exported = self.client.get(f"/analyses/{run['id']}/report")
            self.assertEqual(exported.status_code, 200)
            self.assertEqual(exported.json(), report)
            self.assertIn("attachment", exported.headers["content-disposition"])

    def test_invalid_analysis_is_not_recorded(self):
        with patch.object(main, "analyze_file", side_effect=ValueError("Invalid features")):
            response = self.client.post("/predict", files={"file": ("bad.csv", b"bad")})
        self.assertEqual(response.status_code, 400)
        self.assertEqual(store.list_analyses()["total"], 0)
        self.assertEqual(list(store.REPORT_DIR.iterdir()), [])

    def test_persistence_failure_does_not_return_success(self):
        with (
            patch.object(main, "analyze_file", return_value=api_report()),
            patch.object(main, "save_analysis", side_effect=OSError("disk full")),
        ):
            response = self.client.post("/predict", files={"file": ("traffic.json", b"{}")})
        self.assertEqual(response.status_code, 500)
        self.assertEqual(store.list_analyses()["total"], 0)

    def test_empty_history_and_retired_endpoint(self):
        self.assertEqual(self.client.get("/analyses").json(), {"items": [], "total": 0})
        self.assertEqual(self.client.get("/logs").status_code, 404)

    def test_inspection_does_not_create_analysis_records(self):
        response = self.client.post("/files/inspect", files={"file": ("traffic.csv", b"data")})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(store.list_analyses()["total"], 0)

    def test_pagination_and_missing_reports(self):
        for query in ("limit=0", "limit=101", "offset=-1"):
            self.assertEqual(self.client.get(f"/analyses?{query}").status_code, 422)
        self.assertEqual(self.client.get("/analyses/123/report").status_code, 404)
        analysis_id = store.save_analysis(sample_report())
        store.get_report(analysis_id).unlink()
        self.assertEqual(self.client.get(f"/analyses/{analysis_id}/report").status_code, 404)

    def test_report_path_cannot_escape_storage_directory(self):
        analysis_id = store.save_analysis(sample_report())
        secret = self.root / "outside.json"
        secret.write_text('{"secret": true}')
        with closing(sqlite3.connect(store.DB_PATH)) as db, db:
            db.execute(
                "UPDATE analyses SET report_filename = ? WHERE id = ?",
                ("../outside.json", analysis_id),
            )
        self.assertEqual(self.client.get(f"/analyses/{analysis_id}/report").status_code, 404)

    def test_real_model_analysis_report_round_trip(self):
        payload = json.dumps({"feature_order": feature_names(), "rows": [[0] * 115]})
        response = self.client.post("/predict", files={"file": ("real.json", payload.encode())})
        self.assertEqual(response.status_code, 200)
        report = response.json()
        run = self.client.get("/analyses").json()["items"][0]
        self.assertEqual(run["summary"], report["summary"])
        self.assertEqual(self.client.get(f"/analyses/{run['id']}/report").json(), report)
        store.init_db()
        self.assertEqual(store.list_analyses()["total"], 1)


if __name__ == "__main__":
    unittest.main()
