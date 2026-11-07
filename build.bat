@echo off
setlocal
echo =======================================================
echo  OrgTree Master Project Build (C++17 + React/Vite)
echo =======================================================

echo.
echo [1/2] Compiling C++ Backend & Tests with MSYS2 GCC...
call "%~dp0backend\build.bat"
if %ERRORLEVEL% neq 0 (
    echo Error: C++ compilation failed.
    exit /b %ERRORLEVEL%
)

echo.
echo [2/2] Building React Frontend with Vite & TypeScript...
call npm.cmd --prefix "%~dp0frontend" run build
if %ERRORLEVEL% neq 0 (
    echo Error: Frontend build failed.
    exit /b %ERRORLEVEL%
)

echo.
echo =======================================================
echo  OrgTree Build Complete & Ready for Local Execution!
echo =======================================================
echo  To run tests:     test.bat
echo  To start app:     run.bat
echo =======================================================

