@echo off
setlocal EnableExtensions

cd /d "%~dp0\..\.."
set "REPO_DIR=%CD%"

set "BRIEF=0"
set "FIX_PORT=0"
:parse_args
if "%~1"=="" goto :args_done
if /i "%~1"=="--brief" set "BRIEF=1"
if /i "%~1"=="--quiet" set "BRIEF=1"
if /i "%~1"=="--fix-port" set "FIX_PORT=1"
shift
goto :parse_args

:args_done
set "PORT=8080"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
    if /i "%%~A"=="PORT" set "PORT=%%~B"
  )
)
set "PORT=%PORT: =%"

set "REV=unknown"
for /f "usebackq delims=" %%R in (`git rev-parse --short HEAD 2^>nul`) do set "REV=%%R"

set "LUMA_RUNNING=0"
where docker >nul 2>&1
if not errorlevel 1 (
  docker info >nul 2>&1
  if not errorlevel 1 (
    for /f "usebackq delims=" %%S in (`docker inspect -f "{{.State.Running}}" lumadraw-app 2^>nul`) do (
      if /i "%%S"=="true" set "LUMA_RUNNING=1"
    )
  )
)

set "PORT_BUSY=0"
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue; if ($c) { exit 0 } else { exit 1 }" >nul 2>&1
if not errorlevel 1 set "PORT_BUSY=1"

set "PORT_CONFLICT=0"
if "%PORT_BUSY%"=="1" if "%LUMA_RUNNING%"=="0" (
  powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -TimeoutSec 1 'http://127.0.0.1:%PORT%/healthz'; if ($r.Content -match 'ok') { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
  if errorlevel 1 set "PORT_CONFLICT=1"
)

set "SUGGESTED_PORT=8081"
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "foreach ($p in 8081..8095) { if (-not (Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue)) { Write-Output $p; break } }"`) do set "SUGGESTED_PORT=%%P"

if "%BRIEF%"=="1" (
  if "%PORT_CONFLICT%"=="1" (
    if "%FIX_PORT%"=="1" (
      call :save_port "%SUGGESTED_PORT%"
      echo ^>^> Port %PORT% sedang dipakai app lain; otomatis dialihkan ke PORT=%SUGGESTED_PORT% ^(.env^).
    ) else (
      echo [Peringatan] Port %PORT% sedang dipakai aplikasi lain. Jalankan scripts\windows\doctor.bat untuk ganti port.
    )
  )
  exit /b 0
)

title LumaDraw Doctor - Cek Sistem ^& Port
echo ====================================================
echo   LumaDraw Doctor - Cek Sistem ^& Prasyarat Windows
echo ====================================================
echo   Folder Repo  : %REPO_DIR%
echo   Commit Git   : %REV%
echo   Port Target  : %PORT%
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo   [!!] Git     : Tidak ditemukan
) else (
  echo   [OK] Git     : Tersedia
)

where docker >nul 2>&1
if errorlevel 1 (
  echo   [--] Docker  : Tidak terpasang
) else (
  docker info >nul 2>&1
  if errorlevel 1 (
    echo   [!!] Docker  : Terpasang, tetapi Docker Desktop belum menyala
  ) else (
    echo   [OK] Docker  : Aktif dan siap dipakai
  )
)

where npm >nul 2>&1
if errorlevel 1 (
  echo   [--] Node.js : Tidak terpasang
) else (
  echo   [OK] Node.js : Tersedia ^(fallback jika Docker mati^)
)

set "HAS_CSC=0"
if exist "%SystemRoot%\Microsoft.NET\Framework64\v4.0.30319\csc.exe" set "HAS_CSC=1"
if exist "%SystemRoot%\Microsoft.NET\Framework\v4.0.30319\csc.exe" set "HAS_CSC=1"
if "%HAS_CSC%"=="1" (
  echo   [OK] .NET    : csc.exe tersedia untuk build LumaDrawLauncher.exe
) else (
  echo   [--] .NET    : csc.exe tidak ditemukan ^(akan memakai fallback VBScript/PS^)
)

if "%LUMA_RUNNING%"=="1" (
  echo   [OK] Port    : Port %PORT% aktif dipakai oleh container lumadraw-app
) else if "%PORT_CONFLICT%"=="1" (
  echo   [!!] Port    : Port %PORT% SEDANG DIPAKAI aplikasi lain!
  if "%FIX_PORT%"=="1" (
    call :save_port "%SUGGESTED_PORT%"
    echo   [OK] Port otomatis dialihkan ke PORT=%SUGGESTED_PORT% di file .env
  ) else (
    echo.
    set "ANS_FIX="
    set /p "ANS_FIX=  Pindahkan port LumaDraw ke %SUGGESTED_PORT% di .env sekarang? [Y/N]: "
    if /i "%ANS_FIX%"=="Y" goto :do_save_port
  )
) else (
  echo   [OK] Port    : Port %PORT% tersedia dan siap dipakai
)
goto :after_port

:do_save_port
call :save_port "%SUGGESTED_PORT%"
echo   [OK] PORT=%SUGGESTED_PORT% disimpan ke .env - jalankan LumaDraw di http://localhost:%SUGGESTED_PORT%

:after_port
echo ====================================================
echo.
pause
exit /b 0

:save_port
set "NEW_PORT=%~1"
powershell -NoProfile -Command "$envPath = Join-Path '%REPO_DIR%' '.env'; if (Test-Path $envPath) { $lines = Get-Content $envPath; if ($lines -match '^PORT=') { $lines = $lines -replace '^PORT=.*', 'PORT=%NEW_PORT%' } else { $lines += 'PORT=%NEW_PORT%' }; Set-Content -Path $envPath -Value $lines -Encoding ASCII } else { Set-Content -Path $envPath -Value 'PORT=%NEW_PORT%' -Encoding ASCII }"
goto :eof
