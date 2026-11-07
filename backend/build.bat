@echo off
setlocal

rem Ensure MSYS2 UCRT64 bin directory is in PATH
if exist "C:\msys64\ucrt64\bin" (
    set "PATH=C:\msys64\ucrt64\bin;%PATH%"
)

set GXX=C:\msys64\ucrt64\bin\g++.exe

if not exist "%GXX%" (
    where g++ >nul 2>nul
    if %ERRORLEVEL% equ 0 (
        set GXX=g++
    ) else (
        echo Error: g++ compiler not found at C:\msys64\ucrt64\bin\g++.exe or in PATH.
        exit /b 1
    )
)

echo Using C++ Compiler: %GXX%
if not exist "%~dp0bin" mkdir "%~dp0bin"

set CORE_SRCS="%~dp0src\Employee.cpp" "%~dp0src\OrganizationTree.cpp"
set FULL_SRCS=%CORE_SRCS% "%~dp0src\SimpleJson.cpp" "%~dp0src\AlgorithmTraces.cpp" "%~dp0src\OrganizationPersistence.cpp" "%~dp0src\HttpServer.cpp" "%~dp0src\ApiController.cpp"

echo.
echo [1/3] Compiling OrgTree REST API Server...
"%GXX%" -std=c++17 -Wall -Wextra -O2 -I "%~dp0include" -o "%~dp0bin\orgtree_server.exe" "%~dp0src\main.cpp" %FULL_SRCS% -lws2_32
if %ERRORLEVEL% neq 0 (
    echo Error: Failed to compile orgtree_server.exe
    exit /b %ERRORLEVEL%
)

echo.
echo [2/3] Compiling General Tree Unit Tests...
"%GXX%" -std=c++17 -Wall -Wextra -O2 -I "%~dp0include" -o "%~dp0bin\orgtree_tests.exe" "%~dp0..\tests\cpp\OrganizationTreeTests.cpp" %CORE_SRCS%
if %ERRORLEVEL% neq 0 (
    echo Error: Failed to compile orgtree_tests.exe
    exit /b %ERRORLEVEL%
)

echo.
echo [3/3] Compiling Backend REST API and Traces Tests...
"%GXX%" -std=c++17 -Wall -Wextra -O2 -I "%~dp0include" -o "%~dp0bin\backend_api_tests.exe" "%~dp0..\tests\cpp\BackendApiTests.cpp" %FULL_SRCS% -lws2_32
if %ERRORLEVEL% neq 0 (
    echo Error: Failed to compile backend_api_tests.exe
    exit /b %ERRORLEVEL%
)

echo.
echo =======================================================
echo Build Successful!
echo Server:        %~dp0bin\orgtree_server.exe
echo Tree Tests:    %~dp0bin\orgtree_tests.exe
echo API Tests:     %~dp0bin\backend_api_tests.exe
echo =======================================================
