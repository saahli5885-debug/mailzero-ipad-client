@echo off
setlocal
title Pochta Zero - iPadOS Gmail PWA Launcher

echo Starting Pochta Zero API Server (127.0.0.1:8787)...
start "Pochta Zero API" cmd /k "npx tsx server/index.ts"

echo Starting Vite Frontend Dev Server (http://localhost:5173)...
start "Pochta Zero Web" cmd /k "npx vite --port=5173"

echo.
echo Both services are starting. Open http://localhost:5173 in your browser.
endlocal
