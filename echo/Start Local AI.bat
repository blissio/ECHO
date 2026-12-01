@echo off
setlocal
title ECHO - Local AI
set "ECHO_OLLAMA=%LOCALAPPDATA%\Programs\Ollama\ollama.exe"
if not exist "%ECHO_OLLAMA%" (
    echo Ollama is not installed. See README.md for setup instructions.
    pause
    exit /b 1
)
set "OLLAMA_NO_CLOUD=1"
set "OLLAMA_MAX_LOADED_MODELS=1"
set "OLLAMA_NUM_PARALLEL=1"
powershell.exe -NoProfile -Command "try { $null = Invoke-WebRequest -Uri 'http://127.0.0.1:11434/api/tags' -UseBasicParsing -TimeoutSec 3; Write-Host 'Ollama is already running.' } catch { Start-Process -FilePath $env:ECHO_OLLAMA -ArgumentList 'serve' -WindowStyle Hidden; Write-Host 'Started local Ollama service.' }"
echo Open ECHO, import logs, and choose Local AI settings in the investigator panel.
echo Select qwen3:0.6b. No cloud model or API key is needed.
pause
