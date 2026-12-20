#!/usr/bin/env bash
set -euo pipefail

echo ">> Pulling latest changes..."
git pull --ff-only

echo ">> Rebuilding and restarting LumaDraw container..."
docker compose up -d --build

echo ">> Cleaning up unused Docker images..."
docker image prune -f >/dev/null 2>&1 || true

echo ">> Container status:"
docker compose ps
