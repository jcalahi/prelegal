"""The SQLite database. It is temporary: every start of the app replaces it with an empty one."""

import sqlite3
from pathlib import Path

SCHEMA = """
CREATE TABLE users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    email         TEXT    NOT NULL UNIQUE,
    password_hash TEXT    NOT NULL,
    created_at    TEXT    NOT NULL DEFAULT CURRENT_TIMESTAMP
);
"""


def init_db(db_path: Path) -> None:
    """Deletes any existing database at db_path and creates a fresh one with the schema."""
    db_path.parent.mkdir(parents=True, exist_ok=True)
    for suffix in ("", "-wal", "-shm", "-journal"):
        Path(f"{db_path}{suffix}").unlink(missing_ok=True)

    with sqlite3.connect(db_path) as conn:
        conn.executescript(SCHEMA)
    conn.close()
