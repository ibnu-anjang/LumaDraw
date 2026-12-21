#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

PORT="8080"
if [[ -f ".env" ]]; then
  env_port="$(grep -E '^PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"'\''' || true)"
  if [[ -n "$env_port" ]]; then
    PORT="$env_port"
  fi
fi

echo ">> Pulling latest changes..."
git pull --ff-only

chmod +x start.sh stop.sh scripts/*.sh 2>/dev/null || true

if [[ -f "${HOME}/.local/share/applications/lumadraw.desktop" || -f "${HOME}/Desktop/LumaDraw.desktop" || -f "${HOME}/Desktop/LumaDraw-Start.desktop" ]]; then
  echo ">> Syncing Linux desktop launcher..."
  ./scripts/install-desktop.sh
fi

echo ">> Rebuilding and restarting LumaDraw container..."
docker compose up -d --build

echo ">> Waiting for /healthz on port ${PORT}..."
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1; then
    echo ">> Healthcheck OK!"
    break
  fi
  sleep 1
done

echo ">> Cleaning up unused Docker images..."
docker image prune -f >/dev/null 2>&1 || true

echo ">> Container status:"
docker compose ps
