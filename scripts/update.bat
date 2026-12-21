@echo off
setlocal EnableExtensions

cd /d "%~dp0\.."
title LumaDraw - Update

set "NO_PAUSE=0"
if /i "%~1"=="--no-pause" set "NO_PAUSE=1"

set "PORT=8080"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%~A"=="PORT" set "PORT=%%~B"
  )
)
set "PORT=%PORT: =%"

echo ^>^> Mengambil update terbaru dari Git...
git pull --ff-only
if errorlevel 1 (
  echo [Error] git pull gagal. Pastikan tidak ada konflik perubahan lokal.
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)

powershell -NoProfile -Command "$d = [Environment]::GetFolderPath('Desktop'); if (Test-Path (Join-Path $d 'LumaDraw.lnk')) { exit 0 } else { exit 1 }" >nul 2>&1
if not errorlevel 1 (
  echo ^>^> Menyinkronkan ulang shortcut Desktop Windows...
  call cmd /c "echo.|%~dp0install-desktop.bat" >nul 2>&1
)

docker info >nul 2>&1
if errorlevel 1 goto :node_update

echo ^>^> Rebuild dan restart container LumaDraw...
docker compose up -d --build
if errorlevel 1 (
  echo [Error] Rebuild container gagal.
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)

echo ^>^> Menunggu /healthz pada port %PORT%...
for /L %%I in (1,1,30) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:%PORT%/healthz'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    echo ^>^> Healthcheck OK!
    goto :cleanup_docker
  )
  timeout /t 1 /nobreak >nul
)

:cleanup_docker
docker image prune -f >nul 2>&1
echo.
docker compose ps
echo.
echo Update selesai!
if "%NO_PAUSE%"=="0" pause
exit /b 0

:node_update
where npm >nul 2>&1
if errorlevel 1 (
  echo Git update selesai. Docker/Node.js tidak aktif di terminal ini.
  if "%NO_PAUSE%"=="0" pause
  exit /b 0
)

echo ^>^> Update dependency dan build ulang ^(Node.js^)...
call npm install
if errorlevel 1 (
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)
call npm run build
echo.
echo Update selesai! Jalankan LumaDraw.bat untuk membuka aplikasi.
if "%NO_PAUSE%"=="0" pause
exit /b 0
