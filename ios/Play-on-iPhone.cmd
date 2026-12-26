@echo off
cd /d "%~dp0"
where node >nul 2>nul || (echo Node.js 20+ is required. & pause & exit /b 1)
if not exist "Game\index.html" node prepare.cjs
node serve.cjs
pause
