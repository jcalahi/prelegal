#!/usr/bin/env bash
# Shared by stop-mac.sh and stop-linux.sh: stops and removes the Prelegal container.
# The database lives inside the container, so it is discarded too.
set -euo pipefail
cd "$(dirname "$0")/.."
docker compose down
echo "Prelegal stopped."
