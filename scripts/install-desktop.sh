#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
APP_DIR="${HOME}/.local/share/applications"
DESKTOP_DIR="${HOME}/Desktop"
ICON_PATH="${REPO_DIR}/public/lumadrawlogo.jpeg"

mkdir -p "$APP_DIR"

cat > "${APP_DIR}/lumadraw-start.desktop" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=LumaDraw (Start & Open)
Comment=Jalankan server lokal LumaDraw dan buka Console Operator di browser
Exec=bash -lc '"${REPO_DIR}/start.sh"'
Icon=${ICON_PATH}
Terminal=false
Categories=Utility;AudioVideo;
EOF

cat > "${APP_DIR}/lumadraw-stop.desktop" <<EOF
[Desktop Entry]
Version=1.0
Type=Application
Name=LumaDraw (Stop Server)
Comment=Hentikan container Docker LumaDraw
Exec=bash -lc '"${REPO_DIR}/stop.sh"'
Icon=${ICON_PATH}
Terminal=false
Categories=Utility;
EOF

chmod +x "${APP_DIR}/lumadraw-start.desktop" "${APP_DIR}/lumadraw-stop.desktop"

if [[ -d "$DESKTOP_DIR" ]]; then
  cp "${APP_DIR}/lumadraw-start.desktop" "${DESKTOP_DIR}/LumaDraw-Start.desktop"
  cp "${APP_DIR}/lumadraw-stop.desktop" "${DESKTOP_DIR}/LumaDraw-Stop.desktop"
  chmod +x "${DESKTOP_DIR}/LumaDraw-Start.desktop" "${DESKTOP_DIR}/LumaDraw-Stop.desktop"
  echo ">> Shortcut Desktop dibuat di ${DESKTOP_DIR}/LumaDraw-Start.desktop dan LumaDraw-Stop.desktop"
fi

echo ">> Shortcut aplikasi terpasang di ${APP_DIR}"
echo ">> Anda sekarang bisa klik ganda LumaDraw-Start.desktop untuk menyalakan & membuka aplikasi."
