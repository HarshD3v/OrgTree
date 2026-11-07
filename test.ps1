# OrgTree Master Test Suite Runner (PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host " OrgTree Master Test Suite Runner" -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan

$treeTestsExe = Join-Path $PSScriptRoot "backend\bin\orgtree_tests.exe"
$apiTestsExe = Join-Path $PSScriptRoot "backend\bin\backend_api_tests.exe"

if (-not (Test-Path $treeTestsExe) -or -not (Test-Path $apiTestsExe)) {
    Write-Host "Binaries not found. Building first..." -ForegroundColor Yellow
    & powershell -ExecutionPolicy Bypass -File "$PSScriptRoot\build.ps1"
}

# 1. General Tree Unit Tests
Write-Host "`n[1/2] Running C++ General Tree Unit Tests (33 Tests)..." -ForegroundColor Yellow
Write-Host "-------------------------------------------------------" -ForegroundColor DarkGray
& $treeTestsExe
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: General Tree unit tests failed." -ForegroundColor Red
    exit 1
}

# 2. Backend API Tests
Write-Host "`n[2/2] Running Backend REST API & Persistence Tests (5 Tests)..." -ForegroundColor Yellow
Write-Host "-------------------------------------------------------" -ForegroundColor DarkGray
& $apiTestsExe
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Backend API tests failed." -ForegroundColor Red
    exit 1
}

Write-Host "`n=======================================================" -ForegroundColor Green
Write-Host " All OrgTree Test Suites Passed Successfully (38/38)!" -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Green

