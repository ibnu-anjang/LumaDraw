#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."

echo ">> Menghentikan container LumaDraw secara aman..."
docker compose down

echo ">> Status container saat ini:"
docker compose ps

if command -v notify-send >/dev/null 2>&1; then
  notify-send -a "LumaDraw" -i "$(pwd)/public/lumadrawlogo.png" "LumaDraw Dimatikan" "Container Docker telah dihentikan." >/dev/null 2>&1 || true
fi
