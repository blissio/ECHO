@echo off
setlocal
cd /d "%~dp0echo"
set ECHO_PORT=4603
echo Starting isolated ECHO cap-warning preview at http://127.0.0.1:4603/
echo This uses a separate browser origin and does not replace the original app.
node server.mjs
pause
