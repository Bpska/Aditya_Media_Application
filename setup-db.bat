@echo off
setlocal
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0setup-db.ps1" %*
exit /b %ERRORLEVEL%
