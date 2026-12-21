@echo off
setlocal EnableExtensions

cd /d "%~dp0\.."
set "REPO_DIR=%CD%"
set "UI_SCRIPT=%REPO_DIR%\scripts\lumadraw-ui.ps1"
set "ICON_PATH=%REPO_DIR%\public\lumadrawlogo.ico"

set "SILENT=0"
if /i "%~1"=="--silent" set "SILENT=1"

title LumaDraw - Pasang Shortcut Desktop Windows

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$desktop = [Environment]::GetFolderPath('Desktop');" ^
  "$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs';" ^
  "foreach ($dir in @($desktop, $startMenu)) {" ^
  "  if (Test-Path $dir) {" ^
  "    Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $dir 'LumaDraw-Start.lnk'), (Join-Path $dir 'LumaDraw-Stop.lnk');" ^
  "    $lnk = $ws.CreateShortcut((Join-Path $dir 'LumaDraw.lnk'));" ^
  "    $lnk.TargetPath = 'powershell.exe';" ^
  "    $lnk.Arguments = '-NoProfile -ExecutionPolicy Bypass -STA -WindowStyle Hidden -File \"' + '%UI_SCRIPT%' + '\"';" ^
  "    $lnk.WorkingDirectory = '%REPO_DIR%';" ^
  "    if (Test-Path '%ICON_PATH%') { $lnk.IconLocation = '%ICON_PATH%' };" ^
  "    $lnk.Description = 'LumaDraw Status, Launcher & Kontrol Server';" ^
  "    $lnk.Save();" ^
  "  }" ^
  "}"

if exist "%SystemRoot%\System32\ie4uinit.exe" "%SystemRoot%\System32\ie4uinit.exe" -show >nul 2>&1

if "%SILENT%"=="1" exit /b 0

echo.
echo ===================================================
echo   Shortcut GUI LumaDraw berhasil dipasang di:
echo     - Desktop     : LumaDraw.lnk ^(ikon LumaDraw^)
echo     - Start Menu  : LumaDraw
echo.
echo   Tinggal klik ganda ikon LumaDraw di Desktop!
echo ===================================================
echo.
pause
