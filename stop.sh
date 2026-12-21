#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

echo ">> Menghentikan container LumaDraw secara aman..."
docker compose down

echo ">> Status container saat ini:"
docker compose ps
