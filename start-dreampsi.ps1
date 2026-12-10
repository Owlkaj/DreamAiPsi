$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$apiDir = Join-Path $root "apps\api"
$webDir = Join-Path $root "apps\web"
$pythonExe = Join-Path $apiDir ".venv\Scripts\python.exe"

if (-not (Test-Path $pythonExe)) {
    Write-Error "Virtualenv backend tidak ditemukan di $pythonExe"
}

Write-Host "Menyalakan Backend DreamPsi di http://127.0.0.1:8000 ..." -ForegroundColor Yellow
$apiProc = Start-Process -FilePath $pythonExe `
    -ArgumentList "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000" `
    -WorkingDirectory $apiDir `
    -PassThru

Write-Host "Menyalakan Frontend DreamPsi di http://localhost:3000 ..." -ForegroundColor Cyan
$webProc = Start-Process -FilePath "cmd.exe" `
    -ArgumentList "/c", "npm run start -- -p 3000" `
    -WorkingDirectory $webDir `
    -PassThru

Write-Host "Menunggu server siap..." -ForegroundColor Gray
for ($i = 0; $i -lt 30; $i++) {
    try {
        Invoke-RestMethod "http://127.0.0.1:8000/api/health" -TimeoutSec 2 | Out-Null
        Invoke-WebRequest "http://127.0.0.1:3000/" -UseBasicParsing -TimeoutSec 2 | Out-Null
        break
    } catch {
        Start-Sleep -Milliseconds 500
    }
}

Write-Host ""
Write-Host "DreamPsi siap dipakai!" -ForegroundColor Green
Write-Host "  Web App : http://localhost:3000" -ForegroundColor Green
Write-Host "  API     : http://127.0.0.1:8000/api/health" -ForegroundColor Gray
Write-Host "Tekan Enter di jendela ini untuk mematikan kedua server." -ForegroundColor DarkYellow

Start-Process "http://localhost:3000"
Read-Host | Out-Null

Write-Host "Mematikan server DreamPsi..." -ForegroundColor Gray
if ($apiProc -and !$apiProc.HasExited) { Stop-Process -Id $apiProc.Id -Force -ErrorAction SilentlyContinue }
if ($webProc -and !$webProc.HasExited) { taskkill /PID $webProc.Id /T /F 2>$null | Out-Null }
Write-Host "Selesai." -ForegroundColor Green
