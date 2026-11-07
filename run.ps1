# OrgTree Local Execution Launcher (PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "=======================================================" -ForegroundColor Cyan
Write-Host " Starting OrgTree Application (Local Windows Demo)" -ForegroundColor Cyan
Write-Host "=======================================================" -ForegroundColor Cyan

$serverExe = Join-Path $PSScriptRoot "backend\bin\orgtree_server.exe"
if (-not (Test-Path $serverExe)) {
    Write-Host "Binaries not found. Building first..." -ForegroundColor Yellow
    & powershell -ExecutionPolicy Bypass -File "$PSScriptRoot\build.ps1"
}

# 1. Start C++ Backend
Write-Host "`n[1/2] Launching C++ REST API Server on port 8085..." -ForegroundColor Yellow
$backendProc = Start-Process -FilePath $serverExe -ArgumentList "--port", "8085" -PassThru
Start-Sleep -Seconds 1

Write-Host "  -> C++ Backend running (PID: $($backendProc.Id))" -ForegroundColor Green

# 2. Launch Browser & Vite Frontend
Write-Host "`n[2/2] Launching React / Vite Web Application..." -ForegroundColor Yellow
Start-Sleep -Seconds 1
Start-Process "http://localhost:4173"

try {
    Set-Location "$PSScriptRoot\frontend"
    & npm.cmd run preview -- --port 4173 --host 127.0.0.1
} finally {
    Write-Host "`nStopping C++ backend server..." -ForegroundColor DarkGray
    Stop-Process -Id $backendProc.Id -Force -ErrorAction SilentlyContinue
    Write-Host "OrgTree shutdown complete." -ForegroundColor Green
}

