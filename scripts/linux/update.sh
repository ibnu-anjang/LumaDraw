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

PID_FILE="/tmp/lumadraw-node-${PORT}.pid"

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
  echo ">> Tip rollback cepat: git reset --hard lumadraw-pre-update"
  notify_update "critical" "Update LumaDraw Gagal" "Periksa terminal untuk detail error (rollback: lumadraw-pre-update)."
}
trap on_error ERR

BEFORE_REV="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"

if ! git ls-remote --exit-code origin HEAD >/dev/null 2>&1; then
  echo "[Error] Tidak dapat terhubung ke remote Git (mode offline). Update dibatalkan agar server tetap aman."
  notify_update "critical" "Update LumaDraw Offline" "Koneksi Git tidak tersedia; jalankan ulang saat online."
  exit 1
fi

git tag -f lumadraw-pre-update HEAD >/dev/null 2>&1 || true

STASHED=false
if ! git diff --quiet 2>/dev/null || ! git diff --cached --quiet 2>/dev/null; then
  echo ">> Terdeteksi perubahan lokal pada file repo:"
  git status -s
  echo ">> Mengamankan perubahan lokal ke git stash sebelum pull..."
  git stash push -m "lumadraw-auto-backup-$(date +%Y%m%d-%H%M%S)" >/dev/null
  STASHED=true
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

if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  IMAGE_REF="${LUMADRAW_IMAGE:-ghcr.io/ibnu-anjang/lumadraw:latest}"
  export LUMADRAW_GIT_REV="$AFTER_REV"
  USED_PREBUILT=false

  if [[ -z "${LUMADRAW_NO_PULL:-}" && "$AFTER_REV" != "unknown" ]]; then
    echo ">> Mengecek image pre-built di GHCR (${IMAGE_REF})..."
    if docker compose pull -q >/dev/null 2>&1; then
      PULLED_REV="$(docker image inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$IMAGE_REF" 2>/dev/null || echo "")"
      if [[ -n "$PULLED_REV" && "$PULLED_REV" == "$AFTER_REV" ]]; then
        echo ">> Image GHCR cocok dengan revisi ${AFTER_REV} — melewati build lokal!"
        docker compose up -d --no-build
        USED_PREBUILT=true
      else
        echo ">> Image GHCR (${PULLED_REV:-tanpa tag rev}) belum menyusul revisi lokal (${AFTER_REV}); rebuild lokal..."
      fi
    else
      echo ">> GHCR belum tersedia atau offline; melanjutkan rebuild lokal..."
    fi
  fi

  if [[ "$USED_PREBUILT" != true ]]; then
    echo ">> Rebuild dan restart container LumaDraw..."
    docker compose up -d --build
  fi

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
  echo "  Mode        : Docker"
  echo "  Healthcheck : $([[ "$HEALTH_OK" == true ]] && echo "OK" || echo "Checking...")"
  echo "  Rollback    : git reset --hard lumadraw-pre-update"
  [[ "$STASHED" == true ]] && echo "  Catatan     : Perubahan lokal diamankan di git stash"
  echo "  URL App     : http://localhost:${PORT}"
  echo "===================================================="
  echo ""
  docker compose ps
  notify_update "normal" "$NOTIFY_TITLE" "$NOTIFY_BODY"
  exit 0
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Git update selesai (${BEFORE_REV} -> ${AFTER_REV}). Docker/Node.js tidak aktif."
  notify_update "normal" "Update Git LumaDraw Selesai" "Repo diperbarui ke ${AFTER_REV}."
  exit 0
fi

echo ">> Update dependency dan build ulang (Node.js fallback)..."
npm install
npm run build

if [[ -f "$PID_FILE" ]] && kill -0 "$(cat "$PID_FILE" 2>/dev/null || echo 0)" 2>/dev/null; then
  echo ">> Merestart server Node.js fallback..."
  ./scripts/linux/start.sh --build --no-open
fi

echo ""
echo "===================================================="
if [[ "$BEFORE_REV" != "$AFTER_REV" ]]; then
  echo "  UPDATE BERHASIL! (${BEFORE_REV} -> ${AFTER_REV})"
  NOTIFY_TITLE="LumaDraw Berhasil Di-update!"
  NOTIFY_BODY="Build Node.js ${BEFORE_REV} -> ${AFTER_REV} selesai"
else
  echo "  SUDAH VERSI TERBARU (${AFTER_REV})"
  NOTIFY_TITLE="LumaDraw Sudah Versi Terbaru (${AFTER_REV})"
  NOTIFY_BODY="Build Node.js selesai di port ${PORT}"
fi
echo "  Mode        : Node.js"
echo "  Rollback    : git reset --hard lumadraw-pre-update"
[[ "$STASHED" == true ]] && echo "  Catatan     : Perubahan lokal diamankan di git stash"
echo "  URL App     : http://localhost:${PORT}"
echo "===================================================="
echo ""
notify_update "normal" "$NOTIFY_TITLE" "$NOTIFY_BODY"
