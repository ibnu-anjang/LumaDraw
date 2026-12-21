@echo off
setlocal EnableExtensions

cd /d "%~dp0"
title LumaDraw - Status ^& Kontrol Cepat

set "PORT=8080"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%~A"=="PORT" set "PORT=%%~B"
  )
)
set "PORT=%PORT: =%"

set "APP_URL=http://localhost:%PORT%"
set "VIEWER_URL=http://localhost:%PORT%/?view=stage"

call :check_status
if "%RUNNING%"=="1" goto :menu_loop

cls
echo ====================================================
echo   LumaDraw - Status ^& Kontrol Cepat
echo ====================================================
echo.
echo Status saat ini : MATI (Belum berjalan)
echo Otomatis menyalakan LumaDraw sekarang...
echo.

call :do_start "1"
if errorlevel 1 (
  echo.
  pause
  exit /b 1
)

echo.
echo Pilih langkah selanjutnya:
echo   [M] Masuk ke Menu Kontrol (Buka Viewer / Stop / Update)
echo   [Enter] Tutup jendela ini (Server tetap berjalan)
echo.
set "choice="
set /p "choice=Pilihan [M/Enter]: "
if /i "%choice%"=="m" goto :menu_loop
exit /b 0

:menu_loop
cls
call :check_status
echo ====================================================
echo   LumaDraw - Status ^& Kontrol Cepat
echo ====================================================
echo.
if "%RUNNING%"=="1" goto :menu_show_active
echo   Status Server    : MATI
goto :menu_after_status

:menu_show_active
echo   Status Server    : AKTIF (%RUN_MODE%)
echo   Console Operator : %APP_URL%
echo   Layar Viewer 2   : %VIEWER_URL%

:menu_after_status
echo.
echo   Pilih aksi:
echo     [1] Buka Console Operator di Browser
echo     [2] Buka Layar Viewer 2 (?view=stage)
echo     [3] Matikan Server (Stop)
echo     [4] Nyalakan Server (Start)
echo     [5] Update ^& Rebuild dari Git
echo     [0] Keluar (tutup jendela ini)
echo.
set "ans="
set /p "ans=  Pilihan [0-5]: "
echo.

if "%ans%"=="" exit /b 0
if "%ans%"=="0" exit /b 0
if "%ans%"=="1" goto :opt_open_operator
if "%ans%"=="2" goto :opt_open_viewer
if "%ans%"=="3" goto :opt_stop
if "%ans%"=="4" goto :opt_start
if "%ans%"=="5" goto :opt_update

echo   Pilihan tidak dikenal.
timeout /t 1 /nobreak >nul
goto :menu_loop

:opt_open_operator
call :check_status
if "%RUNNING%"=="0" (
  call :do_start "1"
) else (
  start "" "%APP_URL%"
)
goto :menu_loop

:opt_open_viewer
call :check_status
if "%RUNNING%"=="0" (
  call :do_start "0"
)
start "" "%VIEWER_URL%"
goto :menu_loop

:opt_stop
call :do_stop
echo.
pause
goto :menu_loop

:opt_start
call :check_status
if not "%RUNNING%"=="1" goto :opt_start_run
echo   Server sudah AKTIF di %APP_URL% (tidak membuka browser baru).
echo.
pause
goto :menu_loop

:opt_start_run
call :do_start "1"
echo.
pause
goto :menu_loop

:opt_update
call "%~dp0scripts\update.bat" --no-pause
echo.
echo   Tekan tombol apa saja untuk memuat ulang menu versi terbaru...
pause >nul
"%~f0"
exit /b 0

:check_status
set "RUNNING=0"
set "RUN_MODE=Mati"
where docker >nul 2>&1
if not errorlevel 1 (
  docker info >nul 2>&1
  if not errorlevel 1 (
    for /f "usebackq delims=" %%S in (`docker inspect -f "{{.State.Running}}" lumadraw-app 2^>nul`) do (
      if /i "%%S"=="true" (
        set "RUNNING=1"
        set "RUN_MODE=Docker"
      )
    )
  )
)
if "%RUNNING%"=="1" goto :eof

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 'http://127.0.0.1:%PORT%/'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if not errorlevel 1 (
  set "RUNNING=1"
  set "RUN_MODE=Node.js"
)
goto :eof

:do_start
set "OPEN_AFTER=%~1"
where docker >nul 2>&1
if errorlevel 1 goto :start_node

docker info >nul 2>&1
if errorlevel 1 goto :start_node

echo ^>^> Menyalakan LumaDraw dengan Docker pada port %PORT%...
docker compose up -d
if errorlevel 1 (
  echo [Error] Gagal menjalankan container Docker.
  exit /b 1
)

echo ^>^> Menunggu layanan siap (/healthz)...
set "READY=0"
for /L %%I in (1,1,30) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 2 'http://127.0.0.1:%PORT%/healthz'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    set "READY=1"
    goto :docker_started_ok
  )
  timeout /t 1 /nobreak >nul
)

:docker_started_ok
if "%READY%"=="0" (
  echo [Peringatan] Healthcheck belum merespons dalam 30 detik.
  exit /b 1
)
echo.
echo LumaDraw aktif dan sehat! (Docker)
echo   Console Operator : %APP_URL%
echo   Layar Viewer 2   : %VIEWER_URL%
if "%OPEN_AFTER%"=="1" start "" "%APP_URL%"
exit /b 0

:start_node
where npm >nul 2>&1
if errorlevel 1 (
  echo [Error] Docker Desktop maupun Node.js tidak ditemukan.
  echo Silakan install Docker Desktop atau Node.js LTS terlebih dahulu.
  exit /b 1
)

echo ^>^> Menyalakan LumaDraw dengan Node.js ^(mode background^) pada port %PORT%...
if not exist "node_modules" (
  echo ^>^> Menginstall dependency pertama kali ^(npm install^)...
  call npm install
  if errorlevel 1 exit /b 1
)
if not exist "dist" (
  echo ^>^> Membangun aplikasi pertama kali ^(npm run build^)...
  call npm run build
  if errorlevel 1 exit /b 1
)

start "LumaDraw Server" /min cmd /c "npx vite preview --port %PORT% --host"
set "READY=0"
for /L %%I in (1,1,20) do (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 'http://127.0.0.1:%PORT%/'; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if not errorlevel 1 (
    set "READY=1"
    goto :node_started_ok
  )
  timeout /t 1 /nobreak >nul
)

:node_started_ok
if "%READY%"=="0" (
  echo [Peringatan] Server Node.js belum merespons di port %PORT%.
  exit /b 1
)
echo.
echo LumaDraw aktif dan sehat! (Node.js)
echo   Console Operator : %APP_URL%
echo   Layar Viewer 2   : %VIEWER_URL%
if "%OPEN_AFTER%"=="1" start "" "%APP_URL%"
exit /b 0

:do_stop
echo ^>^> Menghentikan server LumaDraw...
where docker >nul 2>&1
if not errorlevel 1 (
  docker info >nul 2>&1
  if not errorlevel 1 (
    docker compose down
  )
)
powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1
echo ^>^> LumaDraw sudah dihentikan.
goto :eof
