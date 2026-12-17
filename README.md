# Prelegal

Prelegal is a platform for drafting common legal agreements.

## Status

**In progress.** The project is expected to be completed within one week, by December 24, 2026.

## Running Prelegal

Prelegal runs as a single Docker container. You need Docker and a `.env` file in the project root containing `KILO_API_KEY`.

| Platform | Start | Stop |
| --- | --- | --- |
| Mac | `scripts/start-mac.sh` | `scripts/stop-mac.sh` |
| Linux | `scripts/start-linux.sh` | `scripts/stop-linux.sh` |
| Windows | `scripts\start-windows.ps1` | `scripts\stop-windows.ps1` |

The app is then at http://localhost:8000. Sign-in is a demo for now: any email and password work.

The SQLite database lives inside the container and is created from scratch each time the app starts, so stopping Prelegal discards all data.

## Project layout

- `frontend/`: Next.js app, exported to static files that the backend serves.
- `backend/`: FastAPI app (a uv project), serving the JSON API under `/api` and the frontend everywhere else.
- `templates/`: the legal agreement templates, listed in `catalog.json`.
- `scripts/`: start and stop scripts.

## Development without Docker

```bash
cd frontend && npm ci && npm run build              # builds frontend/out
cd ../backend && uv run uvicorn app.main:app --reload  # serves it at http://localhost:8000
```

For live frontend changes, run `npm run dev` in `frontend/` (http://localhost:3000).
