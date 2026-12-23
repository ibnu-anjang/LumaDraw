#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
APP_DIR="${HOME}/.local/share/applications"
ICON_DIR="${HOME}/.local/share/icons/hicolor/256x256/apps"
DESKTOP_DIR="${HOME}/Desktop"
ICON_PATH="${REPO_DIR}/public/lumadrawlogo.png"
MENU_SCRIPT="${REPO_DIR}/scripts/linux/menu.sh"
LAUNCH_SCRIPT="${REPO_DIR}/scripts/linux/launch-desktop.sh"

chmod +x "${REPO_DIR}/LumaDraw.sh" "${REPO_DIR}/scripts/linux/"*.sh

mkdir -p "$APP_DIR" "$ICON_DIR"
cp "$ICON_PATH" "${ICON_DIR}/lumadraw.png"
gtk-update-icon-cache -f "${HOME}/.local/share/icons/hicolor" >/dev/null 2>&1 || true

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
update-desktop-database "$APP_DIR" >/dev/null 2>&1 || true

if [[ -d "$DESKTOP_DIR" ]]; then
  DESKTOP_FILE="${DESKTOP_DIR}/LumaDraw.desktop"
  # Hapus dulu agar GNOME Desktop Icons (DING) tidak menahan cache ikon lama
  rm -f "$DESKTOP_FILE"
  sleep 0.2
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
"${REPO_DIR}/scripts/linux/doctor.sh" --quiet || true
