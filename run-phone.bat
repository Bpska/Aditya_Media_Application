@echo off
setlocal
echo ============================================================
echo   Aditya Media - Run Flutter App on USB Phone
echo ============================================================
adb reverse tcp:5100 tcp:5100
if errorlevel 1 (
  echo [WARN] adb reverse failed. Check USB debugging or use your PC LAN IP.
) else (
  echo [OK] USB port 5100 forwarded ^(phone 127.0.0.1:5100 -^> PC :5100^)
)
cd /d "%~dp0flutter_app"
flutter run --dart-define=API_BASE_URL=http://127.0.0.1:5100/api/v1 %*
