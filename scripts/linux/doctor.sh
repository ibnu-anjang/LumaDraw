#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
REPO_DIR="$(pwd)"

QUIET=false
FIX_PORT=false
for arg in "$@"; do
  case "$arg" in
    --quiet) QUIET=true ;;
    --fix-port) FIX_PORT=true ;;
  esac
done

PORT="8080"
if [[ -f ".env" ]]; then
  env_port="$(grep -E '^PORT=' .env | tail -n 1 | cut -d '=' -f 2 | tr -d '[:space:]"'\''' || true)"
  if [[ -n "$env_port" ]]; then
    PORT="$env_port"
  fi
fi

VER="$(node -e "try{console.log(require('./package.json').version||'1.3.0')}catch{console.log('1.3.0')}" 2>/dev/null || echo "1.3.0")"
REV="$(git rev-parse --short HEAD 2>/dev/null || echo "unknown")"

is_port_busy() {
  local p="$1"
  if command -v ss >/dev/null 2>&1; then
    ss -ltn 2>/dev/null | grep -qE ":${p}\b" && return 0
  elif command -v lsof >/dev/null 2>&1; then
    lsof -iTCP:"$p" -sTCP:LISTEN -t >/dev/null 2>&1 && return 0
  fi
  curl -fsS --max-time 1 "http://127.0.0.1:${p}/" >/dev/null 2>&1
}

find_free_port() {
  local candidate
  for candidate in $(seq 8081 8095); do
    if ! is_port_busy "$candidate"; then
      echo "$candidate"
      return 0
    fi
  done
  echo "8099"
}

save_port_to_env() {
  local new_port="$1"
  if [[ -f ".env" ]]; then
    if grep -qE '^PORT=' .env; then
      sed -i -E "s/^PORT=.*/PORT=${new_port}/" .env
    else
      printf "\nPORT=%s\n" "$new_port" >> .env
    fi
  else
    printf "PORT=%s\n" "$new_port" > .env
  fi
}

LUMA_RUNNING=false
LUMA_MODE="Mati"
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  if [[ "$(docker inspect -f '{{.State.Running}}' lumadraw-app 2>/dev/null || echo "false")" == "true" ]]; then
    LUMA_RUNNING=true
    LUMA_MODE="Docker"
  fi
fi
if [[ "$LUMA_RUNNING" != true ]] && curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/" 2>/dev/null | grep -qi "LumaDraw"; then
  LUMA_RUNNING=true
  LUMA_MODE="Node.js"
fi

PORT_CONFLICT=false
if is_port_busy "$PORT" && [[ "$LUMA_RUNNING" != true ]]; then
  # Confirm if another process (not LumaDraw /healthz) holds the port
  if ! curl -fsS --max-time 1 "http://127.0.0.1:${PORT}/healthz" 2>/dev/null | grep -qx "ok"; then
    PORT_CONFLICT=true
  fi
fi

if [[ "$QUIET" == true ]]; then
  if [[ "$PORT_CONFLICT" == true ]]; then
    SUGGESTED="$(find_free_port)"
    if [[ "$FIX_PORT" == true ]]; then
      save_port_to_env "$SUGGESTED"
      echo ">> Port ${PORT} sedang dipakai aplikasi lain; otomatis dialihkan ke PORT=${SUGGESTED} (.env)."
    else
      echo "[Peringatan] Port ${PORT} sedang dipakai aplikasi lain (mis. container/service lain)."
      echo ">> Jalankan ./scripts/linux/doctor.sh atau buat file .env berisi PORT=${SUGGESTED}."
    fi
  fi
  exit 0
fi

echo "===================================================="
echo "  LumaDraw Doctor — Cek Sistem & Prasyarat"
echo "===================================================="
echo "  Versi App     : v${VER} (${REV})"
echo "  Folder Repo   : ${REPO_DIR}"
echo "  Port Target   : ${PORT}"
echo ""

if command -v git >/dev/null 2>&1; then
  echo "  [OK] Git      : $(git --version)"
else
  echo "  [!!] Git      : Tidak ditemukan (diperlukan untuk update.sh)"
fi

if command -v docker >/dev/null 2>&1; then
  if docker info >/dev/null 2>&1; then
    echo "  [OK] Docker   : Aktif ($(docker --version | cut -d',' -f1))"
  else
    echo "  [!!] Docker   : Terpasang, tetapi daemon belum menyala (sudo systemctl start docker)"
  fi
else
  echo "  [--] Docker   : Tidak terpasang"
fi

if command -v node >/dev/null 2>&1 && command -v npm >/dev/null 2>&1; then
  echo "  [OK] Node.js  : $(node -v) / npm $(npm -v)"
else
  echo "  [--] Node.js  : Tidak terpasang"
fi

if [[ "$LUMA_RUNNING" == true ]]; then
  if [[ "$LUMA_MODE" == "Docker" ]]; then
    HEALTH="$(curl -fsS --max-time 2 "http://127.0.0.1:${PORT}/healthz" 2>/dev/null || echo "starting")"
    echo "  [OK] Server   : container lumadraw-app AKTIF di port ${PORT} (health: ${HEALTH})"
  else
    echo "  [OK] Server   : LumaDraw Node.js AKTIF di port ${PORT}"
  fi
elif [[ "$PORT_CONFLICT" == true ]]; then
  SUGGESTED="$(find_free_port)"
  echo "  [!!] Port     : Port ${PORT} SEDANG DIPAKAI aplikasi lain!"
  if [[ "$FIX_PORT" == true ]]; then
    save_port_to_env "$SUGGESTED"
    echo "  [OK] Port baru PORT=${SUGGESTED} otomatis disimpan ke .env"
  elif [[ -t 0 ]]; then
    echo ""
    read -r -p "  Pindahkan port LumaDraw ke ${SUGGESTED} di .env sekarang? [Y/n]: " ans
    if [[ -z "$ans" || "${ans,,}" == "y" ]]; then
      save_port_to_env "$SUGGESTED"
      echo "  [OK] PORT=${SUGGESTED} disimpan ke .env — gunakan http://localhost:${SUGGESTED}"
    fi
  else
    echo "  >> Solusi: tulis PORT=${SUGGESTED} ke file .env"
  fi
else
  echo "  [OK] Port     : Port ${PORT} tersedia dan siap dipakai"
fi

if [[ -f "${HOME}/Desktop/LumaDraw.desktop" || -f "${HOME}/.local/share/applications/lumadraw.desktop" ]]; then
  echo "  [OK] Shortcut : Terpasang di Linux Desktop / App Launcher"
else
  echo "  [--] Shortcut : Belum dipasang (jalankan: ./scripts/linux/install-desktop.sh)"
fi

DISK_FREE="$(df -h . | awk 'NR==2 {print $4 " bebas (" $5 " terpakai)"}')"
echo "  [OK] Disk     : ${DISK_FREE}"
echo "===================================================="
echo ""
