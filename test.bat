@echo off
setlocal
echo =======================================================
echo  OrgTree Master Test Suite Runner
echo =======================================================

if not exist "%~dp0backend\bin\orgtree_tests.exe" (
    echo Binaries not found. Building first...
    call "%~dp0build.bat"
)

echo.
echo [1/2] Running C++ General Tree Unit Tests (33 Tests)...
echo -------------------------------------------------------
"%~dp0backend\bin\orgtree_tests.exe"
if %ERRORLEVEL% neq 0 (
    echo Error: General Tree unit tests failed.
    exit /b %ERRORLEVEL%
)

echo.
echo [2/2] Running Backend REST API ^& Persistence Tests (5 Tests)...
echo -------------------------------------------------------
"%~dp0backend\bin\backend_api_tests.exe"
if %ERRORLEVEL% neq 0 (
    echo Error: Backend API tests failed.
    exit /b %ERRORLEVEL%
)

echo.
echo =======================================================
echo  All OrgTree Test Suites Passed Successfully (38/38)!
echo =======================================================

