@echo off
setlocal
title OrgTree Frontend (Port 4173)

echo =======================================================
echo  Starting OrgTree Application (Local Windows Demo)
echo =======================================================

if not exist "%~dp0backend\bin\orgtree_server.exe" (
    echo Binaries not found. Building first...
    call "%~dp0build.bat"
)

echo.
echo [1/2] Launching C++ REST API Server on port 8085...
start "OrgTree C++ Backend Engine (Port 8085)" cmd /k ""%~dp0backend\bin\orgtree_server.exe" --port 8085"

echo.
echo [2/2] Launching React / Vite Web Application...
timeout /t 2 /nobreak >nul
start http://localhost:4173

cd /d "%~dp0frontend"
call npm.cmd run preview -- --port 4173 --host 127.0.0.1
if %ERRORLEVEL% neq 0 (
    echo.
    echo [ERROR] Frontend server stopped with error code %ERRORLEVEL%.
)
echo.
pause

