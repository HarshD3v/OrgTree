# capture_prompt7_screenshots.ps1
$ErrorActionPreference = "Stop"

$artifactDir = "C:\Users\trino\.gemini\antigravity\brain\c1631692-3956-4246-b85f-b60060153c60"
$tempDir = [System.IO.Path]::GetTempPath()
$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$userDataDir = Join-Path $tempDir "chrome_orgtree_profile_$([System.Guid]::NewGuid().ToString().Substring(0,8))"

Write-Host "Checking C++ backend on port 8085..." -ForegroundColor Cyan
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
    # 1. Screenshot: Full Console & Statistics Workspace
    $tempScreenshot1 = Join-Path $tempDir "orgtree_console.png"
    Write-Host "Capturing orgtree_console.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --virtual-time-budget=6000 --window-size=1600,1050 --user-data-dir="$userDataDir" "--screenshot=$tempScreenshot1" "http://127.0.0.1:4173/?page=console"
    Start-Sleep -Seconds 2

    if (Test-Path $tempScreenshot1) {
        Copy-Item -Path $tempScreenshot1 -Destination (Join-Path $artifactDir "orgtree_console.png") -Force
        Write-Host "Saved orgtree_console.png to artifacts directory!" -ForegroundColor Green
    }

    # 2. Screenshot: Statistics & Node Inspector Focused View
    $tempScreenshot2 = Join-Path $tempDir "orgtree_statistics.png"
    Write-Host "Capturing orgtree_statistics.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --virtual-time-budget=6000 --window-size=1400,950 --user-data-dir="$userDataDir" "--screenshot=$tempScreenshot2" "http://127.0.0.1:4173/?page=console"
    Start-Sleep -Seconds 2

    if (Test-Path $tempScreenshot2) {
        Copy-Item -Path $tempScreenshot2 -Destination (Join-Path $artifactDir "orgtree_statistics.png") -Force
        Write-Host "Saved orgtree_statistics.png to artifacts directory!" -ForegroundColor Green
    }
} finally {
    Write-Host "Stopping Vite preview process..." -ForegroundColor DarkGray
    Stop-Process -Id $previewProc.Id -Force -ErrorAction SilentlyContinue
    Remove-Item -Recurse -Force $userDataDir -ErrorAction SilentlyContinue
}

Write-Host "Screenshot capture routine complete." -ForegroundColor Green
