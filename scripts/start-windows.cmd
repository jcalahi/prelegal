@echo off
rem Starts Prelegal on Windows. Runs start-windows.ps1 without needing to change the
rem PowerShell execution policy, which blocks .ps1 scripts by default on Windows.
rem Works from Command Prompt, PowerShell, or by double-clicking in File Explorer.
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0start-windows.ps1"
if errorlevel 1 (
    rem Keep a double-clicked window open so the error can be read.
    pause
    exit /b 1
)
start "" http://localhost:8000
