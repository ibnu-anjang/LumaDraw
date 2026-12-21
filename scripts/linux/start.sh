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

if ! command -v docker >/dev/null 2>&1; then
  echo "Error: Docker tidak ditemukan. Pastikan Docker sudah terpasang."
  exit 1
fi

if ! docker info >/dev/null 2>&1; then
  echo "Error: Docker daemon belum aktif. Jalankan service Docker terlebih dahulu (mis. sudo systemctl start docker)."
  exit 1
fi

ALREADY_RUNNING=false
if [[ "$(docker inspect -f '{{.State.Running}}' lumadraw-app 2>/dev/null || echo "false")" == "true" ]]; then
  ALREADY_RUNNING=true
fi

if [[ "$ALREADY_RUNNING" == true && -z "$BUILD_FLAG" ]]; then
  OPEN_BROWSER=false
fi

echo ">> Menyalakan LumaDraw pada port ${PORT}..."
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

APP_URL="http://localhost:${PORT}"
VIEWER_URL="http://localhost:${PORT}/?view=stage"
ICON_PATH="$(pwd)/public/lumadrawlogo.png"

echo ""
echo "LumaDraw aktif dan sehat!"
echo "  Console Operator : ${APP_URL}"
echo "  Layar Viewer 2   : ${VIEWER_URL}"
echo "  Matikan App      : ./scripts/linux/stop.sh"
echo "  Menu Kontrol     : ./LumaDraw.sh"
echo ""

if command -v notify-send >/dev/null 2>&1; then
  if [[ "$ALREADY_RUNNING" == true ]]; then
    notify-send -a "LumaDraw" -i "$ICON_PATH" "LumaDraw Sudah Aktif" "Berjalan di ${APP_URL} (tidak membuka tab baru)" >/dev/null 2>&1 || true
  else
    notify-send -a "LumaDraw" -i "$ICON_PATH" "LumaDraw Aktif" "Siap dipakai di ${APP_URL}" >/dev/null 2>&1 || true
  fi
fi

if [[ "$OPEN_BROWSER" == true ]]; then
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$APP_URL" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$APP_URL" >/dev/null 2>&1 || true
  fi
fi
