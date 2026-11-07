# scratch/run_full_verification.ps1
$ErrorActionPreference = "Stop"

$artifactDir = "C:\Users\trino\.gemini\antigravity\brain\208b337d-2036-4ddb-b7c2-121fd2c64ec6"
if (-not (Test-Path $artifactDir)) {
    New-Item -ItemType Directory -Path $artifactDir -Force | Out-Null
}

Write-Host "Checking C++ backend server on port 8085..." -ForegroundColor Cyan
$serverProc = Get-Process orgtree_server -ErrorAction SilentlyContinue
if (-not $serverProc) {
    Write-Host "Starting orgtree_server.exe on port 8085..."
    $serverProc = Start-Process -FilePath "c:\Harsh\vs code\OrgTree\backend\bin\orgtree_server.exe" -ArgumentList "--port", "8085" -PassThru
    Start-Sleep -Seconds 2
}

try {
    $res = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/organization/load" -Method Post -Body '{"loadSample":true}' -ContentType "application/json" -TimeoutSec 3
    Write-Host "Loaded sample data into C++ engine: $($res.message)" -ForegroundColor Green
} catch {
    Write-Host "Sample data load note: $_" -ForegroundColor Yellow
}

Write-Host "Starting Vite preview on port 5173..." -ForegroundColor Cyan
$previewProc = Start-Process -FilePath "npm.cmd" -ArgumentList "run", "preview", "--", "--port", "5173", "--host", "127.0.0.1" -WorkingDirectory "c:\Harsh\vs code\OrgTree\frontend" -PassThru

# Wait for preview port to be ready
$maxWait = 15
$ready = $false
for ($i = 0; $i -lt $maxWait; $i++) {
    try {
        $test = Invoke-WebRequest -Uri "http://127.0.0.1:5173/" -UseBasicParsing -TimeoutSec 1
        if ($test.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {}
    Start-Sleep -Seconds 1
}

Write-Host "Frontend preview ready: $ready" -ForegroundColor Cyan

try {
    Write-Host "Executing Chrome CDP automated verification & screenshot capture..." -ForegroundColor Yellow
    node "c:\Harsh\vs code\OrgTree\scratch\verify_cdp.cjs" "$artifactDir"
    if ($LASTEXITCODE -ne 0) {
        throw "verify_cdp.cjs failed with exit code $LASTEXITCODE"
    }
} finally {
    Write-Host "Cleaning up Vite preview..." -ForegroundColor DarkGray
    if ($previewProc) {
        Stop-Process -Id $previewProc.Id -Force -ErrorAction SilentlyContinue
    }
}

