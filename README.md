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
| Windows | `scripts\start-windows.cmd` | `scripts\stop-windows.cmd` |

On Windows, install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it first. You can double-click the `.cmd` scripts in File Explorer or run them from Command Prompt or PowerShell. They run the matching `.ps1` scripts without changing the PowerShell execution policy, which blocks scripts by default. The start script opens the app in your browser when it is ready.

The app is then at http://localhost:8000. Sign-in is a demo for now: any email and password work. You then tell the AI assistant what you need: it picks the right agreement from the 11 it supports (Mutual NDA, Cloud Service, Professional Services, Software License, Data Processing, Business Associate, Service Level, AI Addendum, Pilot, Design Partner and Partnership), fills it in as you chat, and suggests the closest one if you ask for something it can't draft. Download it as a PDF when it is done.

The assistant uses `KILO_API_KEY` to reach the Kilo AI Gateway (model `gpt-6-luna`, served by Cerebras). Without the key the rest of the app works, but the chat reports that the assistant is not set up.

The SQLite database lives inside the container and is created from scratch each time the app starts, so stopping Prelegal discards all data.

## Project layout

- `frontend/`: Next.js app, exported to static files that the backend serves.
- `backend/`: FastAPI app (a uv project), serving the JSON API under `/api` and the frontend everywhere else.
- `templates/`: the legal agreement templates, listed in `catalog.json`.
- `documents.json`: the supported documents and the fields the assistant fills in for each. The backend and the frontend both read it, so a document's fields are defined in one place.
- `scripts/`: start and stop scripts.

## Development without Docker

```bash
cd frontend && npm ci && npm run build              # builds frontend/out
cd ../backend && uv run uvicorn app.main:app --reload  # serves it at http://localhost:8000
```

The backend reads `KILO_API_KEY` from the project's `.env` file.

For live frontend changes, run `npm run dev` in `frontend/` (http://localhost:3000). The AI chat does not work there, because the dev server cannot reach the backend's `/api`; test the chat on http://localhost:8000 after `npm run build`.
