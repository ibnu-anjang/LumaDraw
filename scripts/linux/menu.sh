#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$REPO_DIR"

PORT="8080"
if [[ -f ".env" ]]; then
  env_port="$(grep -E '^PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"'\''' || true)"
  if [[ -n "$env_port" ]]; then
    PORT="$env_port"
  fi
fi

APP_URL="http://localhost:${PORT}"
VIEWER_URL="http://localhost:${PORT}/?view=stage"
ICON_PATH="${REPO_DIR}/public/lumadrawlogo.png"

notify_user() {
  local title="$1"
  local body="$2"
  if command -v notify-send >/dev/null 2>&1; then
    notify-send -a "LumaDraw" -i "$ICON_PATH" "$title" "$body" >/dev/null 2>&1 || true
  fi
}

RUN_MODE="Mati"

is_running() {
  if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
    local state
    state="$(docker inspect -f '{{.State.Running}}' lumadraw-app 2>/dev/null || echo "false")"
    if [[ "$state" == "true" ]]; then
      RUN_MODE="Docker"
      return 0
    fi
  fi

  if curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/" 2>/dev/null | grep -qi "LumaDraw"; then
    RUN_MODE="Node.js"
    return 0
  fi

  RUN_MODE="Mati"
  return 1
}

open_url() {
  local url="$1"
  if command -v xdg-open >/dev/null 2>&1; then
    xdg-open "$url" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then
    open "$url" >/dev/null 2>&1 || true
  fi
}

# Handle direct Desktop right-click actions
case "${1:-}" in
  --open-viewer)
    if ! is_running; then
      ./scripts/linux/start.sh --no-open
    fi
    open_url "$VIEWER_URL"
    exit 0
    ;;
  --stop)
    if is_running; then
      ./scripts/linux/stop.sh
      notify_user "LumaDraw Dimatikan" "Container Docker sudah berhenti."
    else
      notify_user "LumaDraw Sudah Mati" "Tidak ada container yang berjalan."
    fi
    exit 0
    ;;
esac

clear 2>/dev/null || true
echo "===================================================="
echo "  LumaDraw — Status & Kontrol Cepat"
echo "===================================================="
echo ""

HAS_DOCKER=false
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  HAS_DOCKER=true
fi

if [[ "$HAS_DOCKER" != true ]] && ! command -v npm >/dev/null 2>&1; then
  echo "[Error] Docker daemon belum aktif dan Node.js (npm) tidak ditemukan."
  echo "Jalankan: sudo systemctl start docker (atau install Node.js LTS)."
  notify_user "LumaDraw Gagal Start" "Docker dan Node.js tidak tersedia."
  echo ""
  read -r -p "Tekan Enter untuk menutup..."
  exit 1
fi

if ! is_running; then
  echo "Status saat ini : MATI (Belum berjalan)"
  echo "Otomatis menyalakan LumaDraw sekarang..."
  echo ""
  ./scripts/linux/start.sh
  echo ""
  echo "Pilih langkah selanjutnya:"
  echo "  [M] Masuk ke Menu Kontrol (Buka Viewer / Stop / Update)"
  echo "  [Enter] Tutup jendela ini (Server tetap berjalan)"
  echo ""
  read -r -p "Pilihan [M/Enter]: " choice
  if [[ "${choice,,}" != "m" ]]; then
    exit 0
  fi
fi

# Already running: show clear live status & control menu
while true; do
  clear 2>/dev/null || true
  echo "===================================================="
  echo "  LumaDraw — Status & Kontrol Cepat"
  echo "===================================================="
  echo ""
  if is_running; then
    if [[ "$RUN_MODE" == "Docker" ]]; then
      HEALTH="$(curl -fsS --max-time 2 "http://127.0.0.1:${PORT}/healthz" 2>/dev/null || echo "starting")"
      echo "  Status Server    : AKTIF (Docker • Health: ${HEALTH})"
    else
      echo "  Status Server    : AKTIF (Node.js fallback)"
    fi
    echo "  Console Operator : ${APP_URL}"
    echo "  Layar Viewer 2   : ${VIEWER_URL}"
  else
    echo "  Status Server    : MATI"
  fi
  echo ""
  echo "  Pilih aksi:"
  echo "    [1] Buka Console Operator di Browser"
  echo "    [2] Buka Layar Viewer 2 (?view=stage)"
  echo "    [3] Matikan Server (Stop)"
  echo "    [4] Nyalakan Server (Start)"
  echo "    [5] Update & Rebuild dari Git"
  echo "    [6] Cek Sistem & Port (Doctor)"
  echo "    [0] Keluar (tutup jendela ini)"
  echo ""
  read -r -p "  Pilihan [0-6]: " ans
  echo ""

  case "$ans" in
    1)
      if ! is_running; then
        ./scripts/linux/start.sh
      else
        open_url "$APP_URL"
      fi
      ;;
    2)
      if ! is_running; then
        ./scripts/linux/start.sh --no-open
      fi
      open_url "$VIEWER_URL"
      ;;
    3)
      ./scripts/linux/stop.sh
      echo ""
      read -r -p "  Tekan Enter untuk kembali ke menu..."
      ;;
    4)
      if is_running; then
        echo "  Server sudah AKTIF di ${APP_URL} (tidak membuka browser baru)."
      else
        ./scripts/linux/start.sh
      fi
      echo ""
      read -r -p "  Tekan Enter untuk kembali ke menu..."
      ;;
    5)
      ./scripts/linux/update.sh
      echo ""
      read -r -p "  Tekan Enter untuk kembali ke menu..."
      ;;
    6)
      ./scripts/linux/doctor.sh
      read -r -p "  Tekan Enter untuk kembali ke menu..."
      ;;
    0|"")
      exit 0
      ;;
    *)
      echo "  Pilihan tidak dikenal."
      sleep 1
      ;;
  esac
done
