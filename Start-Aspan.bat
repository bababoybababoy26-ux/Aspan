@echo off
cd /d "%~dp0"
if not exist node_modules\express\package.json (
 call npm ci
 if errorlevel 1 goto end
)
call npm run demo
:end
pause
