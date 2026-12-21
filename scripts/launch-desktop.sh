#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/.." && pwd)"
MENU_SCRIPT="${REPO_DIR}/scripts/desktop-menu.sh"

# Gunakan terminal yang otomatis menutup jendela saat script selesai (menghindari "Read Only — Command exited" pada GNOME Console)
if command -v kitty >/dev/null 2>&1; then
  exec kitty --title "LumaDraw" "$MENU_SCRIPT"
elif command -v xfce4-terminal >/dev/null 2>&1; then
  exec xfce4-terminal --title="LumaDraw" -e "$MENU_SCRIPT"
elif command -v konsole >/dev/null 2>&1; then
  exec konsole -e "$MENU_SCRIPT"
elif command -v gnome-terminal >/dev/null 2>&1; then
  exec gnome-terminal --title="LumaDraw" -- "$MENU_SCRIPT"
elif command -v kgx >/dev/null 2>&1; then
  exec kgx --title="LumaDraw" -e "$MENU_SCRIPT"
else
  exec "$MENU_SCRIPT"
fi
