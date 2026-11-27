@echo off
rem Nov 26 2026 (Craft): double-click to save your BizzyBee API key on this PC (see bb-key.ps1).
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0bb-key.ps1" %*
pause
