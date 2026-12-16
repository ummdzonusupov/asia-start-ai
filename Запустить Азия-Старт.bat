@echo off
chcp 65001 >nul
title Азия-Старт ИИ-Помощник

cd /d "%~dp0"

if not exist "backend\server.js" (
  echo [ОШИБКА] Не найден backend\server.js
  pause
  exit /b 1
)

if not exist "frontend\frontend\dist\index.html" (
  echo [ОШИБКА] Не найдена сборка frontend\frontend\dist\index.html
  echo Сначала выполните npm run build в папке frontend\frontend.
  pause
  exit /b 1
)

echo Запуск бэкенда на http://localhost:5000 ...
start "Asia-Start Backend" /min cmd /k "cd /d "%~dp0backend" && node server.js"

timeout /t 2 /nobreak >nul

echo Запуск фронтенда на http://localhost:4173 ...
start "Asia-Start Frontend" /min cmd /c "cd /d "%~dp0frontend\frontend" && npx vite preview --port 4173"

timeout /t 2 /nobreak >nul

echo Открываю браузер...
start "" "http://localhost:4173"
exit /b 0