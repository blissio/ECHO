@echo off
setlocal
title ECHO - Local Server
cd /d "%~dp0"

where node >nul 2>&1
if errorlevel 1 (
    echo Node.js was not found. Install Node.js, then run this launcher again.
    echo https://nodejs.org/
    pause
    exit /b 1
)

node "%~dp0scripts\launch-echo.mjs"
if errorlevel 1 (
    echo.
    echo ECHO could not start. If port 4600 is already in use, ECHO may already be running.
    echo See the error above for details.
    pause
    exit /b 1
)
