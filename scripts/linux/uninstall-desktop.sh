#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/../.."
APP_DIR="${HOME}/.local/share/applications"
ICON_FILE="${HOME}/.local/share/icons/hicolor/256x256/apps/lumadraw.png"
DESKTOP_FILE="${HOME}/Desktop/LumaDraw.desktop"

PURGE_IMAGE=false
if [[ "${1:-}" == "--purge-image" ]]; then
  PURGE_IMAGE=true
fi

echo ">> Menghentikan container LumaDraw bila masih berjalan..."
if command -v docker >/dev/null 2>&1 && docker info >/dev/null 2>&1; then
  docker compose down >/dev/null 2>&1 || true
  if [[ "$PURGE_IMAGE" == true ]]; then
    docker image rm lumadraw-lumadraw >/dev/null 2>&1 || true
  elif [[ -t 0 ]]; then
    read -r -p ">> Hapus juga Docker image lokal LumaDraw untuk hemat ruang? [y/N]: " ans
    if [[ "${ans,,}" == "y" ]]; then
      docker image rm lumadraw-lumadraw >/dev/null 2>&1 || true
    fi
  fi
fi

echo ">> Menghapus shortcut Desktop & App Launcher Linux..."
rm -f \
  "$DESKTOP_FILE" \
  "${HOME}/Desktop/LumaDraw-Start.desktop" \
  "${HOME}/Desktop/LumaDraw-Stop.desktop" \
  "${APP_DIR}/lumadraw.desktop" \
  "${APP_DIR}/lumadraw-start.desktop" \
  "${APP_DIR}/lumadraw-stop.desktop" \
  "$ICON_FILE"

gtk-update-icon-cache -f "${HOME}/.local/share/icons/hicolor" >/dev/null 2>&1 || true
update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true

echo ""
echo ">> Uninstall selesai! Shortcut Desktop & container LumaDraw sudah dibersihkan."
echo ">> Folder source code repo tidak dihapus."
