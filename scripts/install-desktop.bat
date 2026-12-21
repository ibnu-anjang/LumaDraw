@echo off
setlocal EnableExtensions

cd /d "%~dp0\.."
set "REPO_DIR=%CD%"
set "TARGET_BAT=%REPO_DIR%\LumaDraw.bat"
set "ICON_PATH=%REPO_DIR%\public\lumadrawlogo.ico"
set "CONHOST_EXE=%SystemRoot%\System32\conhost.exe"

title LumaDraw - Pasang Shortcut Desktop Windows

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$desktop = [Environment]::GetFolderPath('Desktop');" ^
  "$startMenu = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs';" ^
  "foreach ($dir in @($desktop, $startMenu)) {" ^
  "  if (Test-Path $dir) {" ^
  "    Remove-Item -Force -ErrorAction SilentlyContinue (Join-Path $dir 'LumaDraw-Start.lnk'), (Join-Path $dir 'LumaDraw-Stop.lnk');" ^
  "    $lnk = $ws.CreateShortcut((Join-Path $dir 'LumaDraw.lnk'));" ^
  "    if (Test-Path '%CONHOST_EXE%') {" ^
  "      $lnk.TargetPath = '%CONHOST_EXE%';" ^
  "      $lnk.Arguments = 'cmd /c \"\"%TARGET_BAT%\"\"';" ^
  "    } else {" ^
  "      $lnk.TargetPath = '%TARGET_BAT%';" ^
  "    }" ^
  "    $lnk.WorkingDirectory = '%REPO_DIR%';" ^
  "    if (Test-Path '%ICON_PATH%') { $lnk.IconLocation = '%ICON_PATH%' };" ^
  "    $lnk.Description = 'Cek status, nyalakan, buka browser, atau matikan server LumaDraw';" ^
  "    $lnk.Save();" ^
  "  }" ^
  "}"

echo.
echo ===================================================
echo   Shortcut LumaDraw berhasil dipasang di:
echo     - Desktop     : LumaDraw.lnk ^(ikon LumaDraw^)
echo     - Start Menu  : LumaDraw
echo.
echo   Tinggal klik ganda ikon LumaDraw di Desktop!
echo ===================================================
echo.
pause
