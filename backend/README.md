# IoTGuard backend

FastAPI service for traffic classification and saved analysis history. The classifier
input contract is in the
[ML inference guide](../ml/docs/architecture/inference_contract.md).

Requires Python 3.12 or later, as declared in `pyproject.toml`. From `backend/`
on Windows:

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e .
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Use a separately installed supported Python version if `py -3.12` is unavailable.
The virtual environment and package build metadata are ignored by Git.

Open [interactive API docs](http://127.0.0.1:8000/docs) for the request/response
schemas. The [frontend](../frontend/README.md) connects to this address by default.
CORS permits the frontend on `localhost:3000` and `127.0.0.1:3000`.

For a standalone CSV/JSON analysis script and steps to connect it to an upload API and
React page, see the [CSV/JSON upload API guide](../docs/csv-upload-api-guide.md).

| Endpoint | Current behavior |
| --- | --- |
| `POST /predict` | Analyze CSV/JSON, save the summary and full JSON report, then return the results. |
| `GET /analyses` | Return saved summaries, newest first, as `{items, total}`. Supports `limit` (1–100) and `offset` (0 or greater). |
| `GET /analyses/{id}/report` | Download the complete saved JSON report. Missing reports return 404. |
| `POST /files/inspect` | Inspect a nonempty upload of at most 100 MiB by default (configurable via `IOTGUARD_MAX_UPLOAD_MB`). Does not create history. |
| `POST /goon` | Existing demonstration request/response flow used by the dashboard demo route. |

Startup applies [schema.sql](app/schema.sql) to `app/db/traffic.db`. It creates the
`analyses` table and removes the old `logs` test table. Existing analysis runs are
preserved on restart. The obsolete `/logs` endpoint has been removed.

Each successful `/predict` request creates a separate run, even for the same filename.
The database stores queryable summary columns, the entire summary as JSON, and the
report filename. The complete response, including every prediction and feature
statistics, is saved in `app/db/reports/<unique-id>.json`. Original uploads are not
saved. Invalid uploads do not create records; a report/database write failure does
not return a successful analysis response.

The frontend's `/dashboard/recent-activities` page lists saved runs and exports
their reports. The dashboard card displays the latest two. Back up both
`app/db/traffic.db` and `app/db/reports/` together; generated data is ignored by Git.

Run history/API checks in an environment with the backend dependencies:

```bash
backend/.venv/bin/python -m unittest discover -s backend/tests -p test_analysis_history.py
```
