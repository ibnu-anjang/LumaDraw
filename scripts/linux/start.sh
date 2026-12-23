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

BUILD_FLAG=""
OPEN_BROWSER=true

for arg in "$@"; do
  case "$arg" in
    --build|-b)
      BUILD_FLAG="--build"
      ;;
    --no-open)
      OPEN_BROWSER=false
      ;;
    *)
      echo "Opsi tidak dikenal: $arg"
      echo "Penggunaan: ./scripts/linux/start.sh [--build] [--no-open]"
      exit 1
      ;;
  esac
done

APP_URL="http://localhost:${PORT}"
VIEWER_URL="http://localhost:${PORT}/?view=stage"
ICON_PATH="$(pwd)/public/lumadrawlogo.png"
PID_FILE="/tmp/lumadraw-node-${PORT}.pid"
LOG_FILE="/tmp/lumadraw-node-${PORT}.log"

notify_start() {
  local title="$1"
  local body="$2"
  if command -v notify-send >/dev/null 2>&1; then
    notify-send -a "LumaDraw" -i "$ICON_PATH" "$title" "$body" >/dev/null 2>&1 || true
  fi
}

open_browser() {
  if [[ "$OPEN_BROWSER" != true ]]; then
    return 0
  fi
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$APP_URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$APP_URL" >/dev/null 2>&1 || true
  fi
}

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  ALREADY_RUNNING=false
  if [[ "$(docker inspect -f '{{.State.Running}}' lumadraw-app 2>/dev/null || echo "false")" == "true" ]]; then
    ALREADY_RUNNING=true
  fi

  if [[ "$ALREADY_RUNNING" == true && -z "$BUILD_FLAG" ]]; then
    OPEN_BROWSER=false
  fi

  GIT_REV="$(git rev-parse --short HEAD 2>/dev/null || echo "")"
  if [[ -n "$GIT_REV" ]]; then
    export LUMADRAW_GIT_REV="$GIT_REV"
  fi

  echo ">> Menyalakan LumaDraw dengan Docker pada port ${PORT}..."
  if [[ -n "$BUILD_FLAG" ]]; then
    docker compose up -d --build
  else
    docker compose up -d
  fi

  echo ">> Menunggu layanan siap (/healthz)..."
  READY=false
  for _ in $(seq 1 30); do
    if curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1; then
      READY=true
      break
    fi
    sleep 1
  done

  if [[ "$READY" != true ]]; then
    echo "Peringatan: Healthcheck belum merespons dalam 30 detik. Cek log dengan: docker compose logs -f"
    exit 1
  fi

  echo ""
  echo "LumaDraw aktif dan sehat (Docker)!"
  echo "  Console Operator : ${APP_URL}"
  echo "  Layar Viewer 2   : ${VIEWER_URL}"
  echo "  Matikan App      : ./scripts/linux/stop.sh"
  echo "  Menu Kontrol     : ./LumaDraw.sh"
  echo ""

  if [[ "$ALREADY_RUNNING" == true ]]; then
    notify_start "LumaDraw Sudah Aktif" "Berjalan di ${APP_URL} (tidak membuka tab baru)"
  else
    notify_start "LumaDraw Aktif" "Siap dipakai di ${APP_URL}"
  fi

  open_browser
  exit 0
fi

# Fallback to local Node.js (vite preview) when Docker is absent or daemon is stopped
if ! command -v npm >/dev/null 2>&1; then
  echo "Error: Docker tidak aktif/terpasang dan Node.js (npm) tidak ditemukan."
  echo "Aktifkan Docker (sudo systemctl start docker) atau install Node.js LTS."
  exit 1
fi

ALREADY_RUNNING=false
if curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/" 2>/dev/null | grep -qi "LumaDraw"; then
  ALREADY_RUNNING=true
fi

if [[ "$ALREADY_RUNNING" == true && -z "$BUILD_FLAG" ]]; then
  echo ">> LumaDraw sudah aktif via Node.js di ${APP_URL}"
  notify_start "LumaDraw Sudah Aktif" "Berjalan via Node.js di ${APP_URL}"
  exit 0
fi

if [[ "$ALREADY_RUNNING" == true && -n "$BUILD_FLAG" ]]; then
  if [[ -f "$PID_FILE" ]]; then
    OLD_PID="$(cat "$PID_FILE" 2>/dev/null || true)"
    if [[ -n "$OLD_PID" ]] && kill -0 "$OLD_PID" 2>/dev/null; then
      kill "$OLD_PID" >/dev/null 2>&1 || true
      sleep 1
    fi
  fi
fi

echo ">> Menyalakan LumaDraw dengan Node.js (fallback tanpa Docker) pada port ${PORT}..."
if [[ ! -d "node_modules" ]]; then
  echo ">> Menginstall dependency pertama kali (npm install)..."
  npm install
fi

if [[ -n "$BUILD_FLAG" || ! -d "dist" ]]; then
  echo ">> Membangun aplikasi (npm run build)..."
  npm run build
fi

nohup npx vite preview --port "${PORT}" --host >"${LOG_FILE}" 2>&1 &
NODE_PID=$!
echo "$NODE_PID" > "$PID_FILE"

READY=false
for _ in $(seq 1 20); do
  if curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/" >/dev/null 2>&1; then
    READY=true
    break
  fi
  sleep 1
done

if [[ "$READY" != true ]]; then
  echo "Error: Server Node.js gagal merespons di port ${PORT}. Cek log: ${LOG_FILE}"
  exit 1
fi

echo ""
echo "LumaDraw aktif via Node.js!"
echo "  Console Operator : ${APP_URL}"
echo "  Layar Viewer 2   : ${VIEWER_URL}"
echo "  Log Server       : ${LOG_FILE}"
echo "  Matikan App      : ./scripts/linux/stop.sh"
echo ""

notify_start "LumaDraw Aktif (Node.js)" "Siap dipakai di ${APP_URL}"
open_browser
