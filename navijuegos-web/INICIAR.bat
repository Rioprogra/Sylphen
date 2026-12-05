@echo off
title Navijuegos
cd /d "%~dp0"
where node >nul 2>nul || (echo Falta Node.js: se abrira la pagina para instalarlo. Despues vuelve a abrir este archivo. & start https://nodejs.org & pause & exit /b)
if not exist node_modules (call npm install --omit=dev)
start "" cmd /c "timeout /t 2 >nul & start http://localhost:3000"
echo.
echo No cierres esta ventana mientras juegan. Para apagar: Ctrl+C
echo.
node server.js
pause
