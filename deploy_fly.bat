@echo off
setlocal
cd /d "%~dp0"

echo ============================================================
echo   Deploy: Indonesia Smart Building KPI web app  --^>  Fly.io
echo ============================================================
echo   Pre-flight (prepare BEFORE running):
echo     1) Fly.io account            https://fly.io/app/sign-up
echo     2) A payment card on the account (Fly requires it; ~$2/mo, $5 trial credit)
echo     3) Internet connection
echo   You will NOT type a password here - if a login is needed a
echo   browser opens for it.
echo ------------------------------------------------------------
echo   Usage:
echo     deploy_fly.bat                       (default app name + Singapore region)
echo     deploy_fly.bat my-kpi-demo           (custom app name)
echo     deploy_fly.bat my-kpi-demo nrt       (custom app name + region: nrt=Tokyo)
echo ============================================================
echo.

set "ARGS="
if not "%~1"=="" set "ARGS=%ARGS% -AppName %~1"
if not "%~2"=="" set "ARGS=%ARGS% -Region %~2"

powershell -NoProfile -ExecutionPolicy Bypass -File ".\deploy_fly.ps1"%ARGS%
set "RC=%ERRORLEVEL%"

echo.
if "%RC%"=="0" (
  echo [OK] Deploy finished.
) else (
  echo [!] Deploy exited with code %RC%. See messages above.
)
echo.
pause
endlocal
