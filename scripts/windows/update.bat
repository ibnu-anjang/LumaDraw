@echo off
setlocal EnableExtensions

cd /d "%~dp0\..\.."
set "REPO_DIR=%CD%"
set "ICON_PATH=%REPO_DIR%\public\lumadrawlogo.ico"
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

set "BEFORE_REV=unknown"
for /f "usebackq delims=" %%R in (`git rev-parse --short HEAD 2^>nul`) do set "BEFORE_REV=%%R"

git ls-remote --exit-code origin HEAD >nul 2>&1
if errorlevel 1 (
  echo [GAGAL] Tidak dapat menjangkau GitHub ^(sedang offline^). Update dibatalkan dengan aman.
  call :notify_win "Error" "Update LumaDraw Offline" "Koneksi Git tidak tersedia; coba lagi saat online."
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)

git tag -f lumadraw-pre-update HEAD >nul 2>&1

set "STASHED=0"
git diff --quiet >nul 2>&1
if errorlevel 1 set "STASHED=1"
git diff --cached --quiet >nul 2>&1
if errorlevel 1 set "STASHED=1"

if "%STASHED%"=="1" (
  echo ^>^> Terdeteksi perubahan lokal pada file repo:
  git status -s
  echo ^>^> Mengamankan perubahan lokal ke git stash sebelum pull...
  git stash push -m "lumadraw-auto-backup" >nul 2>&1
)

echo ^>^> Mengambil update terbaru dari Git...
git pull --ff-only
if errorlevel 1 (
  echo [GAGAL] git pull gagal. Jalankan "git status" atau rollback: git reset --hard lumadraw-pre-update
  call :notify_win "Error" "Update LumaDraw Gagal" "git pull gagal. Cek terminal atau rollback lumadraw-pre-update."
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)

set "AFTER_REV=unknown"
for /f "usebackq delims=" %%R in (`git rev-parse --short HEAD 2^>nul`) do set "AFTER_REV=%%R"

if /i not "%BEFORE_REV%"=="%AFTER_REV%" (
  echo.
  echo ^>^> Perubahan baru ^(%BEFORE_REV% -^> %AFTER_REV%^):
  git log --oneline -n 5 %BEFORE_REV%..%AFTER_REV% 2>nul
  echo.
)

powershell -NoProfile -Command "$d = [Environment]::GetFolderPath('Desktop'); $s = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'; if ((Test-Path (Join-Path $d 'LumaDraw.lnk')) -or (Test-Path (Join-Path $s 'LumaDraw.lnk')) -or (Test-Path '%REPO_DIR%\LumaDrawLauncher.exe')) { exit 0 } else { exit 1 }" >nul 2>&1
if not errorlevel 1 (
  echo ^>^> Menyinkronkan ulang launcher ^& shortcut Windows...
  call "%~dp0install-desktop.bat" --silent >nul 2>&1
)

docker info >nul 2>&1
if errorlevel 1 goto :node_update

if not "%AFTER_REV%"=="unknown" set "LUMADRAW_GIT_REV=%AFTER_REV%"
set "IMAGE_REF=%LUMADRAW_IMAGE%"
if not defined IMAGE_REF set "IMAGE_REF=ghcr.io/ibnu-anjang/lumadraw:latest"

if defined LUMADRAW_NO_PULL goto :docker_local_build
if "%AFTER_REV%"=="unknown" goto :docker_local_build

echo ^>^> Mengecek image pre-built di GHCR ^(%IMAGE_REF%^)...
docker compose pull -q >nul 2>&1
if errorlevel 1 (
  echo ^>^> GHCR belum tersedia atau offline; melanjutkan rebuild lokal...
  goto :docker_local_build
)

set "PULLED_REV="
for /f "usebackq delims=" %%R in (`docker image inspect -f "{{ index .Config.Labels \"org.opencontainers.image.revision\" }}" "%IMAGE_REF%" 2^>nul`) do set "PULLED_REV=%%R"
if /i not "%PULLED_REV%"=="%AFTER_REV%" (
  echo ^>^> Image GHCR belum menyusul revisi lokal ^(%AFTER_REV%^); rebuild lokal...
  goto :docker_local_build
)

echo ^>^> Image GHCR cocok dengan revisi %AFTER_REV% - melewati build lokal!
docker compose up -d --no-build
if not errorlevel 1 goto :docker_wait_health

:docker_local_build
echo ^>^> Rebuild dan restart container LumaDraw...
docker compose up -d --build
if errorlevel 1 (
  echo [GAGAL] Rebuild container gagal.
  call :notify_win "Error" "Update LumaDraw Gagal" "Rebuild container Docker gagal."
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)

:docker_wait_health

echo ^>^> Menunggu /healthz pada port %PORT%...
set "HEALTH_OK=0"
for /L %%I in (1,1,30) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:%PORT%/healthz'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    set "HEALTH_OK=1"
    goto :cleanup_docker
  )
  timeout /t 1 /nobreak >nul
)

:cleanup_docker
docker image prune -f >nul 2>&1
echo.
docker compose ps
call :show_done_banner "Docker"
if "%NO_PAUSE%"=="0" pause
exit /b 0

:node_update
where npm >nul 2>&1
if errorlevel 1 (
  echo Git update selesai ^(%BEFORE_REV% -^> %AFTER_REV%^). Docker/Node.js tidak aktif.
  call :notify_win "Info" "Update LumaDraw Selesai" "Repo diperbarui ke versi %AFTER_REV%."
  if "%NO_PAUSE%"=="0" pause
  exit /b 0
)

echo ^>^> Update dependency dan build ulang ^(Node.js^)...
call npm install
if errorlevel 1 (
  call :notify_win "Error" "Update LumaDraw Gagal" "npm install gagal."
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)
call npm run build
if errorlevel 1 (
  call :notify_win "Error" "Update LumaDraw Gagal" "npm run build gagal."
  if "%NO_PAUSE%"=="0" pause
  exit /b 1
)
call :show_done_banner "Node.js"
if "%NO_PAUSE%"=="0" pause
exit /b 0

:show_done_banner
set "UPD_MODE=%~1"
echo.
echo ====================================================
if /i not "%BEFORE_REV%"=="%AFTER_REV%" goto :done_updated
echo   SUDAH VERSI TERBARU (%AFTER_REV%)
call :notify_win "Info" "LumaDraw Sudah Versi Terbaru" "Versi %AFTER_REV% (%UPD_MODE%) siap di port %PORT%."
goto :done_footer

:done_updated
echo   UPDATE BERHASIL! (%BEFORE_REV% -^> %AFTER_REV%)
call :notify_win "Info" "LumaDraw Berhasil Di-update!" "Versi %BEFORE_REV% -^> %AFTER_REV% (%UPD_MODE%) siap di port %PORT%."

:done_footer
echo   Mode     : %UPD_MODE%
echo   Rollback : git reset --hard lumadraw-pre-update
if "%STASHED%"=="1" echo   Catatan  : Perubahan lokal diamankan di git stash
echo   URL App  : http://localhost:%PORT%
echo ====================================================
echo.
goto :eof

:notify_win
set "TIP_ICON=%~1"
set "TIP_TITLE=%~2"
set "TIP_MSG=%~3"
start "" /b powershell -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -Command ^
  "try { Add-Type -AssemblyName System.Windows.Forms; Add-Type -AssemblyName System.Drawing; $n = New-Object System.Windows.Forms.NotifyIcon; $n.Icon = if (Test-Path '%ICON_PATH%') { New-Object System.Drawing.Icon('%ICON_PATH%') } else { [System.Drawing.SystemIcons]::Information }; $n.Visible = $true; $icon = [System.Windows.Forms.ToolTipIcon]::%TIP_ICON%; $n.ShowBalloonTip(5000, '%TIP_TITLE%', '%TIP_MSG%', $icon); Start-Sleep -Seconds 5; $n.Dispose() } catch {}" >nul 2>&1
goto :eof
