#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="${HOME}/.local/share/applications"
DESKTOP_DIR="${HOME}/Desktop"
ICON_PATH="${REPO_DIR}/public/lumadrawlogo.png"
MENU_SCRIPT="${REPO_DIR}/scripts/desktop-menu.sh"
LAUNCH_SCRIPT="${REPO_DIR}/scripts/launch-desktop.sh"

chmod +x "${REPO_DIR}/start.sh" "${REPO_DIR}/stop.sh" "${REPO_DIR}/scripts/update.sh" "$MENU_SCRIPT" "$LAUNCH_SCRIPT"

mkdir -p "$APP_DIR"

# Bersihkan shortcut lama (Start & Stop terpisah) agar tidak membingungkan
rm -f \
  "${APP_DIR}/lumadraw-start.desktop" \
  "${APP_DIR}/lumadraw-stop.desktop" \
  "${DESKTOP_DIR}/LumaDraw-Start.desktop" \
  "${DESKTOP_DIR}/LumaDraw-Stop.desktop"

cat > "${APP_DIR}/lumadraw.desktop" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=LumaDraw
GenericName=Lucky Draw Control
Comment=Cek status, nyalakan, buka browser, atau matikan server LumaDraw
Exec=${LAUNCH_SCRIPT}
Icon=${ICON_PATH}
Terminal=false
StartupWMClass=lumadraw
Categories=Utility;AudioVideo;
Actions=OpenViewer;StopServer;

[Desktop Action OpenViewer]
Name=Buka Layar Viewer 2 (?view=stage)
Exec=${MENU_SCRIPT} --open-viewer

[Desktop Action StopServer]
Name=Matikan Server (Stop)
Exec=${MENU_SCRIPT} --stop
EOF

chmod +x "${APP_DIR}/lumadraw.desktop"

if [[ -d "$DESKTOP_DIR" ]]; then
  DESKTOP_FILE="${DESKTOP_DIR}/LumaDraw.desktop"
  cp "${APP_DIR}/lumadraw.desktop" "$DESKTOP_FILE"
  chmod +x "$DESKTOP_FILE"
  # Tandai file .desktop sebagai trusted pada GNOME agar tidak perlu klik kanan Allow Launching manual
  if command -v gio >/dev/null 2>&1; then
    gio set "$DESKTOP_FILE" metadata::trusted true >/dev/null 2>&1 || true
  fi
  echo ">> Shortcut tunggal dipasang di ${DESKTOP_FILE}"
fi

echo ">> Shortcut aplikasi terpasang di ${APP_DIR}/lumadraw.desktop"
echo ">> Klik ganda LumaDraw untuk menyalakan otomatis saat mati, atau cek status / matikan saat sudah aktif."
