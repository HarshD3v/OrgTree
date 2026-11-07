# OrgTree Master Project Build (PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host " OrgTree Master Project Build (C++17 + React/Vite)" -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan

# 1. Backend Build
Write-Host "`n[1/2] Compiling C++ Backend & Tests with MSYS2 GCC..." -ForegroundColor Yellow
& powershell -ExecutionPolicy Bypass -File "$PSScriptRoot\backend\build.ps1"
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: C++ compilation failed." -ForegroundColor Red
    exit 1
}

# 2. Frontend Build
Write-Host "`n[2/2] Building React Frontend with Vite & TypeScript..." -ForegroundColor Yellow
& npm.cmd --prefix "$PSScriptRoot\frontend" run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Error: Frontend build failed." -ForegroundColor Red
    exit 1
}

Write-Host "`n=======================================================" -ForegroundColor Green
Write-Host " OrgTree Build Complete & Ready for Local Execution!" -ForegroundColor Green
Write-Host "=======================================================" -ForegroundColor Green
Write-Host "  To run tests:     .\test.ps1" -ForegroundColor White
Write-Host "  To start app:     .\run.ps1" -ForegroundColor White
Write-Host "=======================================================" -ForegroundColor Green

