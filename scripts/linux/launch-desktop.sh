#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "$0")/../.." && pwd)"
MENU_SCRIPT="${REPO_DIR}/scripts/linux/menu.sh"

# Gunakan --class lumadraw agar GNOME menampilkan ikon LumaDraw (bukan ikon Kitty) + warna tema Emerald Gold
if command -v kitty >/dev/null 2>&1; then
  exec kitty \
    --class lumadraw \
    --title "LumaDraw" \
    -o background=#041b11 \
    -o foreground=#f8f5ee \
    -o cursor=#d4af37 \
    -o window_padding_width=18 \
    -o initial_window_width=72c \
    -o initial_window_height=22c \
    "$MENU_SCRIPT"
elif command -v xfce4-terminal >/dev/null 2>&1; then
  exec xfce4-terminal --title="LumaDraw" -e "$MENU_SCRIPT"
elif command -v konsole >/dev/null 2>&1; then
  exec konsole -e "$MENU_SCRIPT"
elif command -v gnome-terminal >/dev/null 2>&1; then
  exec gnome-terminal --title="LumaDraw" -- "$MENU_SCRIPT"
elif command -v kgx >/dev/null 2>&1; then
  exec kgx --title="LumaDraw" -e "$MENU_SCRIPT"
elif command -v x-terminal-emulator >/dev/null 2>&1; then
  exec x-terminal-emulator -e "$MENU_SCRIPT"
else
  exec "$MENU_SCRIPT"
fi
