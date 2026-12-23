#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
REPO_DIR="$(pwd)"
ICON_PATH="${REPO_DIR}/public/lumadrawlogo.png"

PORT="8080"
if [[ -f ".env" ]]; then
  env_port="$(grep -E '^PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"'\''' || true)"
  if [[ -n "$env_port" ]]; then
    PORT="$env_port"
  fi
fi

notify_update() {
  local urgency="$1"
  local title="$2"
  local body="$3"
  if command -v notify-send >/dev/null 2>&1; then
    notify-send -u "$urgency" -a "LumaDraw" -i "$ICON_PATH" "$title" "$body" >/dev/null 2>&1 || true
  fi
}

on_error() {
  echo ""
  echo "[GAGAL] Update LumaDraw terhenti karena terjadi error."
  notify_update "critical" "Update LumaDraw Gagal" "Periksa terminal untuk melihat detail error."
}
trap on_error ERR

BEFORE_REV="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"

if ! git ls-remote --exit-code origin HEAD >/dev/null 2>&1; then
  echo "[Error] Tidak dapat terhubung ke remote Git (mode offline). Update dibatalkan agar container tetap aman."
  notify_update "critical" "Update LumaDraw Offline" "Koneksi Git tidak tersedia; jalankan ulang saat online."
  exit 1
fi

echo ">> Mengambil update terbaru dari Git..."
git pull --ff-only

AFTER_REV="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"

if [[ "$BEFORE_REV" != "$AFTER_REV" && "$BEFORE_REV" != "unknown" ]]; then
  echo ""
  echo ">> Perubahan baru (${BEFORE_REV} -> ${AFTER_REV}):"
  git log --oneline -n 5 "${BEFORE_REV}..${AFTER_REV}" || true
  echo ""
fi

chmod +x LumaDraw.sh scripts/linux/*.sh 2>/dev/null || true

if [[ -f "${HOME}/.local/share/applications/lumadraw.desktop" || -f "${HOME}/Desktop/LumaDraw.desktop" || -f "${HOME}/Desktop/LumaDraw-Start.desktop" ]]; then
  echo ">> Menyinkronkan shortcut Linux Desktop..."
  ./scripts/linux/install-desktop.sh
fi

echo ">> Rebuild dan restart container LumaDraw..."
docker compose up -d --build

echo ">> Menunggu /healthz pada port ${PORT}..."
HEALTH_OK=false
for _ in $(seq 1 30); do
  if curl -fsS "http://127.0.0.1:${PORT}/healthz" >/dev/null 2>&1; then
    HEALTH_OK=true
    break
  fi
  sleep 1
done

echo ">> Membersihkan image Docker lama..."
docker image prune -f >/dev/null 2>&1 || true

echo ""
echo "===================================================="
if [[ "$BEFORE_REV" != "$AFTER_REV" ]]; then
  echo "  UPDATE BERHASIL! (${BEFORE_REV} -> ${AFTER_REV})"
  NOTIFY_TITLE="LumaDraw Berhasil Di-update!"
  NOTIFY_BODY="Versi ${BEFORE_REV} -> ${AFTER_REV} aktif di http://localhost:${PORT}"
else
  echo "  SUDAH VERSI TERBARU (${AFTER_REV})"
  NOTIFY_TITLE="LumaDraw Sudah Versi Terbaru (${AFTER_REV})"
  NOTIFY_BODY="Container rebuild selesai & aktif di http://localhost:${PORT}"
fi
echo "  Healthcheck : $([[ "$HEALTH_OK" == true ]] && echo "OK" || echo "Checking...")"
echo "  URL App     : http://localhost:${PORT}"
echo "===================================================="
echo ""
docker compose ps

notify_update "normal" "$NOTIFY_TITLE" "$NOTIFY_BODY"
