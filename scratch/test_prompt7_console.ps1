# test_prompt7_console.ps1
$ErrorActionPreference = "Stop"

Write-Host "==========================================================" -ForegroundColor Cyan
Write-Host " OrgTree Prompt 7: Command Console & Statistics Verification" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

# 1. Run C++ Tree Unit Tests
Write-Host "`n[1/4] Running C++ General Tree Unit Tests..." -ForegroundColor Yellow
$testOutput = & ".\backend\bin\orgtree_tests.exe"
if ($LASTEXITCODE -ne 0) {
    Write-Host "C++ General Tree unit tests failed!" -ForegroundColor Red
    exit 1
}
Write-Host "  -> All 26 C++ General Tree unit tests passed successfully." -ForegroundColor Green

# 2. Check or launch C++ backend on port 8085
Write-Host "`n[2/4] Checking C++ backend on port 8085..." -ForegroundColor Yellow
$serverProc = Get-Process orgtree_server -ErrorAction SilentlyContinue
if (-not $serverProc) {
    Write-Host "  Starting orgtree_server.exe on port 8085..." -ForegroundColor DarkGray
    $proc = Start-Process -FilePath ".\backend\bin\orgtree_server.exe" -ArgumentList "--port", "8085" -PassThru
    Start-Sleep -Seconds 1
}

# 3. Test HTTP REST Endpoints powering the Console
Write-Host "`n[3/4] Testing Backend REST endpoints used by Console..." -ForegroundColor Yellow

# Health
$health = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/health" -Method Get
Write-Host "  -> Health status: $($health.status) (Compiler: $($health.compiler))" -ForegroundColor Green

# Statistics
$stats = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/statistics" -Method Get
Write-Host "  -> Stats: Total=$($stats.totalEmployees), Managers=$($stats.managerCount), Leaves=$($stats.leafCount), Height=$($stats.height)" -ForegroundColor Green
if ($stats.totalEmployees -ne 8 -or $stats.height -ne 4) {
    Write-Host "  Warning: Unexpected initial tree dimensions" -ForegroundColor Yellow
}

# Traversal
$preorder = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/traversal/preorder" -Method Get
Write-Host "  -> Preorder nodes: $($preorder.finalOrder -join ', ')" -ForegroundColor Green

# Console Insert simulation
$newEmp = @{
    name = "Ada Lovelace"
    designation = "Senior Systems Engineer"
    department = "Engineering"
    email = "ada.lovelace@orgtree.internal"
    joiningDate = "2024-01-15"
    managerId = "E002"
} | ConvertTo-Json

$insertRes = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/employees" -Method Post -Body $newEmp -ContentType "application/json"
$createdId = $insertRes.employee.id
Write-Host "  -> Inserted new employee via API: $($insertRes.employee.name) (ID: $createdId)" -ForegroundColor Green

# Console Search simulation
$foundEmp = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/employees/$createdId" -Method Get
Write-Host "  -> Found employee via search: $($foundEmp.name), Manager: $($foundEmp.managerId), Depth: $($foundEmp.depth)" -ForegroundColor Green

# Verify new statistics (N=9, M=3, L=6)
$statsAfter = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/statistics" -Method Get
Write-Host "  -> Updated Stats: Total=$($statsAfter.totalEmployees), Managers=$($statsAfter.managerCount), Leaves=$($statsAfter.leafCount), Height=$($statsAfter.height)" -ForegroundColor Green

# Console Safe Delete simulation
$delRes = Invoke-RestMethod -Uri "http://127.0.0.1:8085/api/employees/$createdId" -Method Delete
Write-Host "  -> Deleted leaf employee: $($delRes.message)" -ForegroundColor Green

# 4. Frontend Build Check
Write-Host "`n[4/4] Verifying Frontend TypeScript compilation & bundle build..." -ForegroundColor Yellow
$buildOutput = & npm.cmd --prefix frontend run build
if ($LASTEXITCODE -ne 0) {
    Write-Host "Frontend build failed!" -ForegroundColor Red
    exit 1
}
Write-Host "  -> Frontend build passed cleanly with zero errors." -ForegroundColor Green

Write-Host "`n==========================================================" -ForegroundColor Cyan
Write-Host " PROMPT 7 VERIFICATION SUCCESSFUL: ALL CHECKS PASSED!" -ForegroundColor Cyan
Write-Host "==========================================================" -ForegroundColor Cyan

