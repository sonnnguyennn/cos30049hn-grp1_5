CREATE TABLE IF NOT EXISTS analyses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    file_name TEXT,
    mode TEXT NOT NULL,
    rows INTEGER NOT NULL CHECK (rows > 0),
    benign INTEGER NOT NULL CHECK (benign >= 0),
    malicious INTEGER NOT NULL CHECK (malicious >= 0),
    model_id TEXT NOT NULL,
    processing_ms REAL NOT NULL,
    summary_json TEXT NOT NULL CHECK (json_valid(summary_json)),
    report_filename TEXT NOT NULL UNIQUE,
    CHECK (benign + malicious = rows)
);

-- Retire the old upload-inspection test logs; saved analyses are kept on restart.
DROP TABLE IF EXISTS logs;
