@echo off
title Localhost party games
cd /d "%~dp0"
node -e "process.exit(parseInt(process.versions.node) >= 24 ? 0 : 1)" 2>nul
if errorlevel 1 (
  echo Install Node.js 24 or later from https://nodejs.org, then try again.
  pause
  exit /b 1
)
if not exist dist\index.html (
  call npm ci
  call npm run build
)
node server/index.ts
pause
