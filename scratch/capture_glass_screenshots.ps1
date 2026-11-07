# scratch/capture_glass_screenshots.ps1
$ErrorActionPreference = "Stop"

$artifactDir = "C:\Users\trino\.gemini\antigravity\brain\c1631692-3956-4246-b85f-b60060153c60"
$tempDir = [System.IO.Path]::GetTempPath()
$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$userDataDir = Join-Path $tempDir "chrome_glass_profile_$([System.Guid]::NewGuid().ToString().Substring(0,8))"

Write-Host "Ensuring C++ backend is running on port 8085..." -ForegroundColor Cyan
$serverProc = Get-Process orgtree_server -ErrorAction SilentlyContinue
if (-not $serverProc) {
    Write-Host "Starting orgtree_server.exe on port 8085..."
    $serverProc = Start-Process -FilePath ".\backend\bin\orgtree_server.exe" -ArgumentList "--port", "8085" -PassThru
    Start-Sleep -Seconds 1
}

Write-Host "Starting Vite preview on port 4173..." -ForegroundColor Cyan
$previewProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "preview", "--", "--port", "4173", "--host", "127.0.0.1" -WorkingDirectory "c:\Harsh\vs code\OrgTree\frontend" -PassThru
Start-Sleep -Seconds 3

try {
    # 1. Executive Overview
    $shot1 = Join-Path $artifactDir "glass_overview.png"
    Write-Host "Capturing glass_overview.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot1" "http://127.0.0.1:4173/?page=overview"
    Start-Sleep -Seconds 2

    # 2. Algorithm Lab
    $shot2 = Join-Path $artifactDir "glass_algorithm_lab.png"
    Write-Host "Capturing glass_algorithm_lab.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --virtual-time-budget=7000 --window-size=1600,1050 --user-data-dir="$userDataDir" "--screenshot=$shot2" "http://127.0.0.1:4173/?page=algorithms"
    Start-Sleep -Seconds 2

    # 3. Command Console
    $shot3 = Join-Path $artifactDir "glass_console.png"
    Write-Host "Capturing glass_console.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot3" "http://127.0.0.1:4173/?page=console"
    Start-Sleep -Seconds 2

    Write-Host "All screenshots captured successfully!" -ForegroundColor Green
} finally {
    Write-Host "Cleaning up Vite preview..." -ForegroundColor DarkGray
    Stop-Process -Id $previewProc.Id -Force -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $userDataDir -ErrorAction SilentlyContinue
}

