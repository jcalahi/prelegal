# Prelegal: one container that serves the API and the statically built frontend on port 8000.
# Build from the repository root, because the frontend build reads ../templates and ../documents.json.

# --- Stage 1: build the frontend to static files (frontend/out) ---
FROM node:22-slim AS frontend
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /repo/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
COPY templates/ /repo/templates/
COPY documents.json /repo/documents.json
RUN npm run build

# --- Stage 2: the FastAPI backend, which also serves the frontend ---
FROM python:3.12-slim
COPY --from=ghcr.io/astral-sh/uv:0.13 /uv /usr/local/bin/uv
ENV UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PYTHON_DOWNLOADS=never
WORKDIR /app
COPY backend/pyproject.toml backend/uv.lock backend/.python-version ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/app ./app
# The document definitions the AI chat works from (the backend never reads the templates).
COPY documents.json ./documents.json
COPY --from=frontend /repo/frontend/out ./static

# The database lives in the container's own filesystem, so every new container starts empty.
ENV PATH="/app/.venv/bin:$PATH" \
    PRELEGAL_STATIC_DIR=/app/static \
    PRELEGAL_DB_PATH=/app/data/prelegal.db \
    PRELEGAL_DOCUMENTS_FILE=/app/documents.json
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
