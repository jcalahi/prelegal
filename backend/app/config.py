"""Settings, read from environment variables."""

import os
from dataclasses import dataclass
from pathlib import Path

from dotenv import load_dotenv

BACKEND_DIR = Path(__file__).resolve().parent.parent

# For local runs, read the project's .env (KILO_API_KEY). In Docker the file is absent and
# docker compose sets the variables; existing variables are never overridden.
load_dotenv(BACKEND_DIR.parent / ".env")


@dataclass(frozen=True)
class Settings:
    # The SQLite database file, recreated every time the app starts.
    db_path: Path
    # The statically built frontend (frontend/out). Not served if the folder is missing.
    static_dir: Path
    # Key for the Kilo AI Gateway. Without it the app still runs, but the AI chat is unavailable.
    kilo_api_key: str | None
    # The definitions of the supported documents and their fields (documents.json).
    documents_file: Path


def load_settings() -> Settings:
    return Settings(
        db_path=Path(os.getenv("PRELEGAL_DB_PATH", BACKEND_DIR / "data" / "prelegal.db")),
        static_dir=Path(os.getenv("PRELEGAL_STATIC_DIR", BACKEND_DIR.parent / "frontend" / "out")),
        kilo_api_key=os.getenv("KILO_API_KEY") or None,
        documents_file=Path(
            os.getenv("PRELEGAL_DOCUMENTS_FILE", BACKEND_DIR.parent / "documents.json")
        ),
    )


settings = load_settings()
