@echo off
cd /d "%~dp0"

if not exist "backend\server.js" (
  echo [ERROR] backend\server.js not found
  pause
  exit /b 1
)

if not exist "frontend\frontend\dist\index.html" (
  echo [ERROR] frontend\frontend\dist\index.html not found
  echo Run npm run build inside frontend\frontend first
  pause
  exit /b 1
)

echo Starting Backend on http://localhost:5000 ...
start "Asia-Start Backend" cmd /k "cd /d "%~dp0backend" && node server.js"

timeout /t 2 /nobreak >nul

echo Starting Frontend...
start "Asia-Start Frontend" cmd /k "cd /d "%~dp0frontend\frontend" && npx vite preview --host"