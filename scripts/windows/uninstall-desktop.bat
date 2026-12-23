@echo off
setlocal EnableExtensions

cd /d "%~dp0\..\.."
set "REPO_DIR=%CD%"

set "PURGE_IMAGE=0"
if /i "%~1"=="--purge-image" set "PURGE_IMAGE=1"

title LumaDraw - Uninstall Shortcut ^& Container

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
    echo ^>^> Menghentikan container LumaDraw...
    docker compose down >nul 2>&1
    if "%PURGE_IMAGE%"=="1" (
      docker image rm lumadraw-lumadraw >nul 2>&1
    ) else (
      set "ANS_IMG="
      set /p "ANS_IMG=>> Hapus juga Docker image lokal LumaDraw untuk hemat ruang? [Y/N]: "
      if /i "%ANS_IMG%"=="Y" docker image rm lumadraw-lumadraw >nul 2>&1
    )
  )
)

powershell -NoProfile -Command "Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }" >nul 2>&1

echo ^>^> Menghapus shortcut Desktop, Start Menu, dan launcher .exe...
if exist "%REPO_DIR%\LumaDrawLauncher.exe" del /f /q "%REPO_DIR%\LumaDrawLauncher.exe" >nul 2>&1
if exist "%REPO_DIR%\LumaDrawLauncher.new.exe" del /f /q "%REPO_DIR%\LumaDrawLauncher.new.exe" >nul 2>&1

powershell -NoProfile -Command ^
  "$desktop = [Environment]::GetFolderPath('Desktop');" ^
  "$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs';" ^
  "foreach ($dir in @($desktop, $startMenu)) {" ^
  "  if (Test-Path $dir) {" ^
  "    Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $dir 'LumaDraw.lnk'), (Join-Path $dir 'LumaDraw-Start.lnk'), (Join-Path $dir 'LumaDraw-Stop.lnk');" ^
  "  }" ^
  "}"

if exist "%SystemRoot%\System32\ie4uinit.exe" (
  "%SystemRoot%\System32\ie4uinit.exe" -ClearIconCache >nul 2>&1
  "%SystemRoot%\System32\ie4uinit.exe" -show >nul 2>&1
)

echo.
echo ===================================================
echo   Uninstall selesai!
echo   Shortcut Desktop, Start Menu ^& container dihapus.
echo   Folder source code LumaDraw tetap aman.
echo ===================================================
echo.
pause
exit /b 0
