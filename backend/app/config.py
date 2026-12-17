"""Settings, read from environment variables."""

import os
from dataclasses import dataclass
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent


@dataclass(frozen=True)
class Settings:
    # The SQLite database file, recreated every time the app starts.
    db_path: Path
    # The statically built frontend (frontend/out). Not served if the folder is missing.
    static_dir: Path


def load_settings() -> Settings:
    return Settings(
        db_path=Path(os.getenv("PRELEGAL_DB_PATH", BACKEND_DIR / "data" / "prelegal.db")),
        static_dir=Path(os.getenv("PRELEGAL_STATIC_DIR", BACKEND_DIR.parent / "frontend" / "out")),
    )


settings = load_settings()
