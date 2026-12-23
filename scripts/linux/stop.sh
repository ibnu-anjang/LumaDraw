#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."

PORT="8080"
if [[ -f ".env" ]]; then
  env_port="$(grep -E '^PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"'\''' || true)"
  if [[ -n "$env_port" ]]; then
    PORT="$env_port"
  fi
fi

PID_FILE="/tmp/lumadraw-node-${PORT}.pid"

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  echo ">> Menghentikan container LumaDraw secara aman..."
  docker compose down
  echo ">> Status container saat ini:"
  docker compose ps
fi

if [[ -f "$PID_FILE" ]]; then
  NODE_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
  if [[ -n "$NODE_PID" ]] && kill -0 "$NODE_PID" 2>/dev/null; then
    echo ">> Menghentikan server Node.js fallback (PID ${NODE_PID})..."
    kill "$NODE_PID" >/dev/null 2>&1 || true
    sleep 1
    if kill -0 "$NODE_PID" 2>/dev/null; then
      kill -9 "$NODE_PID" >/dev/null 2>&1 || true
    fi
  fi
  rm -f "$PID_FILE"
fi

echo ">> Server LumaDraw pada port ${PORT} sudah dihentikan."

if command -v notify-send >/dev/null 2>&1; then
  notify-send -a "LumaDraw" -i "$(pwd)/public/lumadrawlogo.png" "LumaDraw Dimatikan" "Server LumaDraw di port ${PORT} telah dihentikan." >/dev/null 2>&1 || true
fi
