@echo off
pushd "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Please install Node.js 18 or newer, then reopen this file.
 pause
 popd
 exit /b 1
)
node scripts/serve.mjs
popd
pause
