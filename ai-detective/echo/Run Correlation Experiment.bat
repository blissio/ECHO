@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is required. Install Node.js and run this file again.
  pause
  exit /b 1
)
node --test tests/*.test.mjs
if errorlevel 1 goto failed
node experiments/correlation-study.mjs ../research/data
if errorlevel 1 goto failed
node experiments/audit-study.mjs ../research/data
if errorlevel 1 goto failed
echo.
echo Experiment complete. Results are in the research\data folder.
echo PDF reports are not rebuilt automatically. See research\REPRODUCE.txt.
pause
exit /b 0
:failed
echo.
echo The experiment stopped because a check failed. Review the output above.
pause
exit /b 1
