# OrgTree Build Script (PowerShell)
# Targeted for MSYS2 UCRT64 GCC 16.2.0

param (
    [switch]$RunTests,
    [switch]$RunServer,
    [int]$Port = 8080
)

$ErrorActionPreference = "Stop"

# Ensure MSYS2 UCRT64 bin directory is in PATH
$UcrtBin = "C:\msys64\ucrt64\bin"
if (Test-Path $UcrtBin) {
    if (-not ($env:PATH -split ';' -contains $UcrtBin)) {
        $env:PATH = "$UcrtBin;$env:PATH"
    }
}

$Gxx = "C:\msys64\ucrt64\bin\g++.exe"
if (-not (Test-Path $Gxx)) {
    $cmd = Get-Command g++ -ErrorAction SilentlyContinue
    if ($cmd) {
        $Gxx = $cmd.Source
    } else {
        Write-Error "Error: g++ compiler not found at C:\msys64\ucrt64\bin\g++.exe or in PATH."
        exit 1
    }
}

Write-Host "Using C++ Compiler: $Gxx"
& $Gxx --version | Select-Object -First 1

$RootDir = (Resolve-Path (Join-Path $PSScriptRoot "..")).Path
$OutputDir = Join-Path $PSScriptRoot "bin"
if (-not (Test-Path $OutputDir)) {
    New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

$IncludeDir = Join-Path $PSScriptRoot "include"
$CoreSources = @(
    (Join-Path $PSScriptRoot "src\Employee.cpp"),
    (Join-Path $PSScriptRoot "src\OrganizationTree.cpp")
)

$FullBackendSources = $CoreSources + @(
    (Join-Path $PSScriptRoot "src\SimpleJson.cpp"),
    (Join-Path $PSScriptRoot "src\AlgorithmTraces.cpp"),
    (Join-Path $PSScriptRoot "src\OrganizationPersistence.cpp"),
    (Join-Path $PSScriptRoot "src\HttpServer.cpp"),
    (Join-Path $PSScriptRoot "src\ApiController.cpp")
)

# 1. Compile OrgTree REST Server
$ServerOut = Join-Path $OutputDir "orgtree_server.exe"
$ServerSources = @(Join-Path $PSScriptRoot "src\main.cpp") + $FullBackendSources

Write-Host "`n[1/3] Compiling OrgTree REST API Server ($ServerOut)..."
$ServerArgs = @(
    "-std=c++17",
    "-Wall",
    "-Wextra",
    "-O2",
    "-I", $IncludeDir,
    "-o", $ServerOut
) + $ServerSources + @("-lws2_32")

& $Gxx @ServerArgs
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to compile OrgTree server."
    exit $LASTEXITCODE
}
Write-Host "REST API Server Build Succeeded." -ForegroundColor Green

# 2. Compile Existing General Tree Unit Tests
$TreeTestOut = Join-Path $OutputDir "orgtree_tests.exe"
$TreeTestSources = @(Join-Path $RootDir "tests\cpp\OrganizationTreeTests.cpp") + $CoreSources

Write-Host "`n[2/3] Compiling General Tree Unit Tests ($TreeTestOut)..."
$TreeTestArgs = @(
    "-std=c++17",
    "-Wall",
    "-Wextra",
    "-O2",
    "-I", $IncludeDir,
    "-o", $TreeTestOut
) + $TreeTestSources

& $Gxx @TreeTestArgs
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to compile General Tree tests."
    exit $LASTEXITCODE
}
Write-Host "General Tree Unit Tests Build Succeeded." -ForegroundColor Green

# 3. Compile Backend REST API & Traces Test Suite
$ApiTestOut = Join-Path $OutputDir "backend_api_tests.exe"
$ApiTestSources = @(Join-Path $RootDir "tests\cpp\BackendApiTests.cpp") + $FullBackendSources

Write-Host "`n[3/3] Compiling Backend REST API & Traces Tests ($ApiTestOut)..."
$ApiTestArgs = @(
    "-std=c++17",
    "-Wall",
    "-Wextra",
    "-O2",
    "-I", $IncludeDir,
    "-o", $ApiTestOut
) + $ApiTestSources + @("-lws2_32")

& $Gxx @ApiTestArgs
if ($LASTEXITCODE -ne 0) {
    Write-Error "Failed to compile Backend API tests."
    exit $LASTEXITCODE
}
Write-Host "Backend API Tests Build Succeeded." -ForegroundColor Green

# Executions if requested
if ($RunTests) {
    Write-Host "`n=======================================================" -ForegroundColor Cyan
    Write-Host " [RUNNING SUITE 1/2] 26 General Tree Unit Tests" -ForegroundColor Cyan
    Write-Host "=======================================================" -ForegroundColor Cyan
    & $TreeTestOut
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

    Write-Host "`n=======================================================" -ForegroundColor Cyan
    Write-Host " [RUNNING SUITE 2/2] Backend API, Traces & Persistence Tests" -ForegroundColor Cyan
    Write-Host "=======================================================" -ForegroundColor Cyan
    & $ApiTestOut
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
}

if ($RunServer) {
    Write-Host "`nRunning OrgTree REST API Server on port $Port..." -ForegroundColor Cyan
    & $ServerOut "--port" $Port
}
