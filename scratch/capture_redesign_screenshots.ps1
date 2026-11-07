# scratch/capture_redesign_screenshots.ps1
$ErrorActionPreference = "Stop"

$artifactDir = "C:\Users\trino\.gemini\antigravity\brain\07efd83e-d0a6-401e-8e6c-ea1ba5ddd8a6"
if (-not (Test-Path $artifactDir)) {
    New-Item -ItemType Directory -Path $artifactDir -Force | Out-Null
}

$tempDir = [System.IO.Path]::GetTempPath()
$chromePath = "C:\Program Files\Google\Chrome\Application\chrome.exe"
$userDataDir = Join-Path $tempDir "chrome_redesign_$([System.Guid]::NewGuid().ToString().Substring(0,8))"

Write-Host "Ensuring C++ backend is running on port 8085..." -ForegroundColor Cyan
$serverProc = Get-Process orgtree_server -ErrorAction SilentlyContinue
if (-not $serverProc) {
    Write-Host "Starting orgtree_server.exe on port 8085..."
    $serverProc = Start-Process -FilePath "c:\Harsh\vs code\OrgTree\backend\bin\orgtree_server.exe" -ArgumentList "--port", "8085" -PassThru
    Start-Sleep -Seconds 2
}

# Ensure sample data is loaded
try {
    $res = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/organization/load" -Method Post -Body '{"loadSample":true}' -ContentType "application/json" -TimeoutSec 3
    Write-Host "Loaded sample data: $($res.message)" -ForegroundColor Green
} catch {
    Write-Host "Sample load note: $_" -ForegroundColor Yellow
}

Write-Host "Starting Vite preview on port 4173..." -ForegroundColor Cyan
$previewProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "preview", "--", "--port", "4173", "--host", "127.0.0.1" -WorkingDirectory "c:\Harsh\vs code\OrgTree\frontend" -PassThru

# Wait for preview port to be ready
$maxWait = 15
$ready = $false
for ($i = 0; $i -lt $maxWait; $i++) {
    try {
        $test = Invoke-WebRequest -Uri "http://127.0.0.1:4173/" -UseBasicParsing -TimeoutSec 1
        if ($test.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {}
    Start-Sleep -Seconds 1
}

Write-Host "Frontend server ready: $ready" -ForegroundColor Cyan

try {
    # 1. Executive Overview
    $shot1 = Join-Path $artifactDir "redesign_overview.png"
    Write-Host "Capturing redesign_overview.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --no-sandbox --disable-gpu --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot1" "http://127.0.0.1:4173/?page=overview"
    Start-Sleep -Seconds 1

    # 2. Org Chart
    $shot2 = Join-Path $artifactDir "redesign_org_chart.png"
    Write-Host "Capturing redesign_org_chart.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --no-sandbox --disable-gpu --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot2" "http://127.0.0.1:4173/?page=tree"
    Start-Sleep -Seconds 1

    # 3. Employee Roster
    $shot3 = Join-Path $artifactDir "redesign_employees.png"
    Write-Host "Capturing redesign_employees.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --no-sandbox --disable-gpu --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot3" "http://127.0.0.1:4173/?page=employees"
    Start-Sleep -Seconds 1

    # 4. Algorithm Lab
    $shot4 = Join-Path $artifactDir "redesign_algorithm_lab.png"
    Write-Host "Capturing redesign_algorithm_lab.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --no-sandbox --disable-gpu --virtual-time-budget=7000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot4" "http://127.0.0.1:4173/?page=algorithms"
    Start-Sleep -Seconds 1

    # 5. Command Console
    $shot5 = Join-Path $artifactDir "redesign_console.png"
    Write-Host "Capturing redesign_console.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --no-sandbox --disable-gpu --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot5" "http://127.0.0.1:4173/?page=console"
    Start-Sleep -Seconds 1

    # 6. Settings
    $shot6 = Join-Path $artifactDir "redesign_settings.png"
    Write-Host "Capturing redesign_settings.png..." -ForegroundColor Yellow
    & $chromePath --headless=new --no-sandbox --disable-gpu --virtual-time-budget=6000 --window-size=1600,1000 --user-data-dir="$userDataDir" "--screenshot=$shot6" "http://127.0.0.1:4173/?page=settings"
    Start-Sleep -Seconds 1

    Write-Host "All screenshots captured successfully!" -ForegroundColor Green
} finally {
    Write-Host "Cleaning up Vite preview..." -ForegroundColor DarkGray
    if ($previewProc) {
        Stop-Process -Id $previewProc.Id -Force -ErrorAction SilentlyContinue
    }
    Remove-Item -Recurse -Force $userDataDir -ErrorAction SilentlyContinue
}
