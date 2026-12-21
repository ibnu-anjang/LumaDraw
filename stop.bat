@echo off
setlocal EnableExtensions

cd /d "%~dp0"
title LumaDraw - Stop Server

where docker >nul 2>&1
if errorlevel 1 (
  echo Docker tidak terdeteksi. Jika menjalankan mode Node.js, cukup tutup jendela start.bat ^(atau tekan Ctrl+C^).
  pause
  exit /b 0
)

docker info >nul 2>&1
if errorlevel 1 (
  echo Docker Desktop sedang tidak berjalan.
  pause
  exit /b 0
)

echo ^>^> Menghentikan container LumaDraw secara aman...
docker compose down

echo.
echo ^>^> Status container saat ini:
docker compose ps
echo.
pause
exit /b 0
