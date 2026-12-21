@echo off
setlocal EnableExtensions

cd /d "%~dp0\..\.."
title LumaDraw - Stop Server

set "NO_PAUSE=0"
if /i "%~1"=="--no-pause" set "NO_PAUSE=1"

set "PORT=8080"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%~A"=="PORT" set "PORT=%%~B"
  )
)
set "PORT=%PORT: =%"

where docker >nul 2>&1
if not errorlevel 1 (
  docker info >nul 2>&1
  if not errorlevel 1 (
    echo ^>^> Menghentikan container LumaDraw secara aman...
    docker compose down
    echo.
    echo ^>^> Status container saat ini:
    docker compose ps
  )
)

powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo.
echo ^>^> Server LumaDraw pada port %PORT% sudah dihentikan.
echo.
if "%NO_PAUSE%"=="0" pause
exit /b 0
