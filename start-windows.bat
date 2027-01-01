@echo off
title 2026 party games
cd /d "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File server.ps1
pause
