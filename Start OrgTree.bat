@echo off
setlocal
title OrgTree Launcher

rem =======================================================
rem  OrgTree - One-Click Application Launcher
rem =======================================================

rem Check if C++ backend executable has been built
if not exist "%~dp0backend\bin\orgtree_server.exe" goto :not_built

rem Check if React frontend has been built
if not exist "%~dp0frontend\dist\index.html" goto :not_built

rem All components built -> Delegate to run.bat to launch backend, frontend and browser
call "%~dp0run.bat"
goto :eof

:not_built
echo =======================================================
echo  OrgTree - Project Not Built
echo =======================================================
echo.
echo  The project has not been built yet.
echo  Please run build.bat first before starting OrgTree.
echo.
echo =======================================================
pause
exit /b 1

