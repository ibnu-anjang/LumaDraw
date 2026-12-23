@echo off
setlocal EnableExtensions

cd /d "%~dp0"
if /i "%~1"=="--cli" goto :cli_mode

if exist "%~dp0LumaDrawLauncher.new.exe" (
  move /y "%~dp0LumaDrawLauncher.new.exe" "%~dp0LumaDrawLauncher.exe" >nul 2>&1
)

set "NEED_BUILD=0"
if not exist "%~dp0LumaDrawLauncher.exe" (
  set "NEED_BUILD=1"
) else (
  powershell -NoProfile -Command "$exe = Get-Item -LiteralPath '%~dp0LumaDrawLauncher.exe'; $cs = '%~dp0scripts\windows\LumaDrawLauncher.cs'; $ico = '%~dp0public\lumadrawlogo.ico'; if (((Test-Path $cs) -and (Get-Item -LiteralPath $cs).LastWriteTimeUtc -gt $exe.LastWriteTimeUtc) -or ((Test-Path $ico) -and (Get-Item -LiteralPath $ico).LastWriteTimeUtc -gt $exe.LastWriteTimeUtc)) { exit 0 } else { exit 1 }" >nul 2>&1
  if not errorlevel 1 set "NEED_BUILD=1"
)

if "%NEED_BUILD%"=="1" (
  if exist "%~dp0scripts\windows\install-desktop.bat" call "%~dp0scripts\windows\install-desktop.bat" --silent >nul 2>&1
)

if exist "%~dp0LumaDrawLauncher.exe" (
  start "" "%~dp0LumaDrawLauncher.exe"
  exit /b 0
)

where wscript >nul 2>&1
if not errorlevel 1 (
  if exist "%~dp0scripts\windows\launch-ui.vbs" (
    wscript.exe "%~dp0scripts\windows\launch-ui.vbs"
    exit /b 0
  )
)

where powershell >nul 2>&1
if not errorlevel 1 (
  start "" powershell -NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File "%~dp0scripts\windows\lumadraw-ui.ps1"
  exit /b 0
)

:cli_mode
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
echo     [6] Cek Sistem ^& Port (Doctor)
echo     [0] Keluar (tutup jendela ini)
echo.
set "ans="
set /p "ans=  Pilihan [0-6]: "
echo.

if "%ans%"=="" exit /b 0
if "%ans%"=="0" exit /b 0
if "%ans%"=="1" goto :opt_open_operator
if "%ans%"=="2" goto :opt_open_viewer
if "%ans%"=="3" goto :opt_stop
if "%ans%"=="4" goto :opt_start
if "%ans%"=="5" goto :opt_update
if "%ans%"=="6" goto :opt_doctor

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
call "%~dp0scripts\windows\update.bat" --no-pause
echo.
echo   Tekan tombol apa saja untuk memuat ulang menu versi terbaru...
pause >nul
"%~f0" --cli
exit /b 0

:opt_doctor
call "%~dp0scripts\windows\doctor.bat"
goto :menu_loop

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
call "%~dp0scripts\windows\start.bat" --no-open --bg
if errorlevel 1 exit /b 1
if "%OPEN_AFTER%"=="1" start "" "%APP_URL%"
exit /b 0

:do_stop
call "%~dp0scripts\windows\stop.bat" --no-pause
goto :eof
