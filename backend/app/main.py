"""The Prelegal app: the JSON API under /api, and the statically built frontend everywhere else."""

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from app.api import chat, health
from app.config import settings
from app.db import init_db


@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db(settings.db_path)
    yield


app = FastAPI(title="Prelegal", lifespan=lifespan)
app.include_router(health.router, prefix="/api")
app.include_router(chat.router, prefix="/api")

# Mounted last so that the API routes above take precedence. html=True serves index.html for
# folders (the frontend is exported with trailing slashes) and 404.html for unknown paths.
if settings.static_dir.is_dir():
    app.mount("/", StaticFiles(directory=settings.static_dir, html=True), name="frontend")
