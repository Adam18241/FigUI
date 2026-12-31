@echo off
setlocal DisableDelayedExpansion
pushd "%~dp0" || exit /b 1

where node.exe >nul 2>&1
if errorlevel 1 (
    echo Node.js is required. Install Node.js 24 LTS and reopen this window.
    set "RESULT=1"
    goto finish
)

node "scripts\build-deployment.mjs"
set "RESULT=%ERRORLEVEL%"

:finish
popd
echo.
if not "%RESULT%"=="0" echo Build failed. Do not upload a partial dist file.
if /I not "%~1"=="--no-pause" pause
exit /b %RESULT%
