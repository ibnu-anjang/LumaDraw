@echo off
setlocal EnableExtensions

cd /d "%~dp0\..\.."
title LumaDraw - Launcher

set "PORT=8080"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%~A"=="PORT" set "PORT=%%~B"
  )
)
set "PORT=%PORT: =%"

set "BUILD_FLAG="
set "OPEN_BROWSER=1"
set "BG_MODE=0"

:parse_args
if "%~1"=="" goto :args_done
if /i "%~1"=="--build" set "BUILD_FLAG=--build"
if /i "%~1"=="-b" set "BUILD_FLAG=--build"
if /i "%~1"=="--no-open" set "OPEN_BROWSER=0"
if /i "%~1"=="--bg" set "BG_MODE=1"
shift
goto :parse_args

:args_done
set "APP_URL=http://localhost:%PORT%"
set "VIEWER_URL=http://localhost:%PORT%/?view=stage"

where docker >nul 2>&1
if errorlevel 1 goto :check_node

docker info >nul 2>&1
if errorlevel 1 goto :docker_not_running

set "ALREADY_RUNNING=0"
for /f "usebackq delims=" %%S in (`docker inspect -f "{{.State.Running}}" lumadraw-app 2^>nul`) do (
  if /i "%%S"=="true" set "ALREADY_RUNNING=1"
)
if "%ALREADY_RUNNING%"=="1" (
  if not defined BUILD_FLAG set "OPEN_BROWSER=0"
)

for /f "usebackq delims=" %%R in (`git rev-parse --short HEAD 2^>nul`) do set "LUMADRAW_GIT_REV=%%R"

echo ^>^> Menyalakan LumaDraw dengan Docker pada port %PORT%...
if defined BUILD_FLAG (
  docker compose up -d --build
) else (
  docker compose up -d
)
if errorlevel 1 (
  echo [Error] Gagal menjalankan container Docker.
  if "%BG_MODE%"=="0" pause
  exit /b 1
)

echo ^>^> Menunggu layanan siap (/healthz)...
set "READY=0"
for /L %%I in (1,1,30) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:%PORT%/healthz'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    set "READY=1"
    goto :docker_ready
  )
  timeout /t 1 /nobreak >nul
)

:docker_ready
if "%READY%"=="0" (
  echo [Peringatan] Healthcheck belum merespons dalam 30 detik. Cek log: docker compose logs -f
  if "%BG_MODE%"=="0" pause
  exit /b 1
)

echo.
echo ===================================================
echo   LumaDraw aktif dan sehat!
echo   Console Operator : %APP_URL%
echo   Layar Viewer 2   : %VIEWER_URL%
echo   Matikan App      : klik ganda scripts\windows\stop.bat
echo ===================================================
echo.

if "%OPEN_BROWSER%"=="1" start "" "%APP_URL%"
if "%BG_MODE%"=="0" pause
exit /b 0

:docker_not_running
echo [Info] Docker terpasang, tetapi Docker Desktop belum berjalan.
where npm >nul 2>&1
if not errorlevel 1 goto :node_mode
echo Silakan buka Docker Desktop terlebih dahulu lalu jalankan ulang start.bat.
if "%BG_MODE%"=="0" pause
exit /b 1

:check_node
where npm >nul 2>&1
if errorlevel 1 goto :no_runtime

:node_mode
echo ^>^> Menyalakan LumaDraw dengan Node.js (tanpa Docker) pada port %PORT%...
if not exist "node_modules" (
  echo ^>^> Menginstall dependency pertama kali ^(npm install^)...
  call npm install
  if errorlevel 1 (
    echo [Error] npm install gagal.
    if "%BG_MODE%"=="0" pause
    exit /b 1
  )
)

if defined BUILD_FLAG (
  call npm run build
  if errorlevel 1 (
    echo [Error] npm run build gagal.
    if "%BG_MODE%"=="0" pause
    exit /b 1
  )
) else if not exist "dist" (
  echo ^>^> Membangun aplikasi pertama kali ^(npm run build^)...
  call npm run build
  if errorlevel 1 (
    echo [Error] npm run build gagal.
    if "%BG_MODE%"=="0" pause
    exit /b 1
  )
)

echo.
echo ===================================================
echo   LumaDraw berjalan via Node.js!
echo   Console Operator : %APP_URL%
echo   Layar Viewer 2   : %VIEWER_URL%
echo   Catatan          : Biarkan jendela ini tetap terbuka selama acara!
echo ===================================================
echo.

if "%BG_MODE%"=="1" goto :node_bg
if "%OPEN_BROWSER%"=="1" start "" "%APP_URL%"
call npx vite preview --port %PORT% --host
exit /b 0

:node_bg
start "LumaDraw Server" /min cmd /c "npx vite preview --port %PORT% --host"
for /L %%I in (1,1,20) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 'http://127.0.0.1:%PORT%/'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    if "%OPEN_BROWSER%"=="1" start "" "%APP_URL%"
    exit /b 0
  )
  timeout /t 1 /nobreak >nul
)
echo [Error] Server Node.js tidak merespons di port %PORT%.
exit /b 1

:no_runtime
echo.
echo [Error] Docker Desktop maupun Node.js tidak ditemukan di komputer ini.
echo Silakan install salah satu:
echo   1. Docker Desktop : https://www.docker.com/products/docker-desktop/
echo   2. Node.js LTS    : https://nodejs.org/
echo Setelah terpasang, klik ganda start.bat lagi.
echo.
if "%BG_MODE%"=="0" pause
exit /b 1
