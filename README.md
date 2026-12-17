# Prelegal

Prelegal is a platform for drafting common legal agreements. It is for founders, small businesses and anyone else who needs a standard agreement, such as an NDA or a cloud service agreement, without starting from a blank page. You describe what you need to an AI assistant, which picks the right agreement and fills it in with you as you chat.

> **Not legal advice.** Prelegal drafts documents from standard templates. The documents it produces are not a substitute for advice from a qualified lawyer, and Prelegal does not check that a document suits your situation. Have a lawyer review any agreement before you sign it.

## Supported agreements

All agreements come from [Common Paper](https://commonpaper.com) standard templates (see `templates/` and `catalog.json`):

- Mutual Non-Disclosure Agreement
- Cloud Service Agreement
- Professional Services Agreement
- Software License Agreement
- Data Processing Agreement
- Business Associate Agreement
- Service Level Agreement
- AI Addendum
- Pilot Agreement
- Design Partner Agreement
- Partnership Agreement

Planned: real sign-up and sign-in (sign-in is a demo today) and saving your documents.

## Status

**In progress.** The project is expected to be completed within one week, by December 24, 2026.

## Running Prelegal

Prelegal runs as a single Docker container.

### Prerequisites

- [Docker](https://docs.docker.com/get-docker/) (Docker Desktop on Mac and Windows), running
- A `.env` file in the project root containing your Kilo AI Gateway key:

  ```
  KILO_API_KEY=your-key-here
  ```

For development without Docker you also need Node.js 22 and [uv](https://docs.astral.sh/uv/) (it installs Python 3.12).

### Start and stop

| Platform | Start | Stop |
| --- | --- | --- |
| Mac | `scripts/start-mac.sh` | `scripts/stop-mac.sh` |
| Linux | `scripts/start-linux.sh` | `scripts/stop-linux.sh` |
| Windows | `scripts\start-windows.cmd` | `scripts\stop-windows.cmd` |

On Windows, install [Docker Desktop](https://www.docker.com/products/docker-desktop/) and start it first. You can double-click the `.cmd` scripts in File Explorer or run them from Command Prompt or PowerShell. They run the matching `.ps1` scripts without changing the PowerShell execution policy, which blocks scripts by default. The start script opens the app in your browser when it is ready.

The app is then at http://localhost:8000. Sign-in is a demo for now: any email and password work. You then tell the AI assistant what you need: it picks the right one of the 11 supported agreements, fills it in as you chat, and suggests the closest one if you ask for something it can't draft. Download it as a PDF when it is done.

### Configuration

The assistant uses `KILO_API_KEY` to reach the Kilo AI Gateway (model `gpt-6-luna`, served by Cerebras). Without the key the rest of the app works, but the chat reports that the assistant is not set up.

### Data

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

## Tests

The frontend has unit tests (Vitest) for the document renderers and the PDF export:

```bash
cd frontend && npm test
```

Run the linter with `npm run lint`. The backend has no automated tests yet.

## Contributing

1. Create a branch from `main` (`feature/...` or `fix/...`).
2. Make your change, keeping a document's fields in `documents.json` rather than duplicating them in code.
3. Check that `npm run build`, `npm test` and `npm run lint` pass in `frontend/`, and try the change in the running app.
4. Update this README if you change features, supported agreements or setup.
5. Open a pull request against `main`.

## License

The legal templates in `templates/` are from Common Paper and are licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/); see `templates/LICENSE.txt`. The rest of the project does not have a license yet.
