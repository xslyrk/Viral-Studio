# Viral Studio Launcher for PowerShell
Write-Host "🎬 Iniciando Viral Studio..." -ForegroundColor Cyan

$env:Path = [System.Environment]::GetEnvironmentVariable("Path","User") + ";" + [System.Environment]::GetEnvironmentVariable("Path","Machine")
$env:PYTHONIOENCODING = "utf-8"
$env:PYTHONUTF8 = "1"

Start-Process "http://localhost:3001"
Set-Location "$PSScriptRoot\studio\server"
node src\server.js
