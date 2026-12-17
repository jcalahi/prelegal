#!/usr/bin/env bash
# Shared by start-mac.sh and start-linux.sh: builds and starts the Prelegal container,
# then waits until the app answers.
set -euo pipefail
cd "$(dirname "$0")/.."

if ! docker info > /dev/null 2>&1; then
  echo "Docker is not running. Start Docker and try again." >&2
  exit 1
fi
if [ ! -f .env ]; then
  echo "No .env file in $(pwd). Create one with KILO_API_KEY=... and try again." >&2
  exit 1
fi

docker compose up -d --build

echo "Waiting for Prelegal to start..."
for _ in $(seq 1 30); do
  if curl -fs http://localhost:8000/api/health > /dev/null; then
    echo "Prelegal is running at http://localhost:8000"
    exit 0
  fi
  sleep 1
done
echo "Prelegal did not answer within 30 seconds. See the logs with: docker compose logs" >&2
exit 1
