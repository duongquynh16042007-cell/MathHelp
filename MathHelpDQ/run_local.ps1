# Quick Local Development Launcher for MathHelp1 Full-Stack (Windows PowerShell)
param(
    [int]$Port = 8000
)

$ErrorActionPreference = "Stop"
$Root = Split-Path -Parent $MyInvocation.MyCommand.Path
$Backend = Join-Path $Root "backend"
$VenvPy = Join-Path $Backend ".venv\Scripts\python.exe"
$VenvAlembic = Join-Path $Backend ".venv\Scripts\alembic.exe"
$VenvUvicorn = Join-Path $Backend ".venv\Scripts\uvicorn.exe"

if (-not (Test-Path $VenvPy)) {
    Write-Host "Creating Python 3.13 virtual environment..."
    py -3.13 -m venv (Join-Path $Backend ".venv")
    & (Join-Path $Backend ".venv\Scripts\pip.exe") install -r (Join-Path $Backend "requirements.txt")
}

Push-Location $Backend
try {
    if (-not $env:APP_ENV) { $env:APP_ENV = "development" }
    if (-not $env:DATABASE_URL) { $env:DATABASE_URL = "sqlite:///./local_dev.db" }
    if (-not $env:SECRET_KEY) { $env:SECRET_KEY = "local-dev-only-secret-key-at-least-32-chars" }
    if (-not $env:EMAIL_TRANSPORT) { $env:EMAIL_TRANSPORT = "sandbox_memory" }
    if (-not $env:PUBLIC_BASE_URL) { $env:PUBLIC_BASE_URL = "http://127.0.0.1:$Port" }

    Write-Host "[1/3] Running database migrations (alembic upgrade head)..."
    & $VenvAlembic upgrade head
    Write-Host "[2/3] Seeding 4 chapters, 13 lessons, 29 questions (idempotent)..."
    & $VenvPy -m app.cli seed
    Write-Host "[3/3] Starting MathHelp1 Full-Stack at http://127.0.0.1:$Port ..."
    & $VenvUvicorn app.main:app --host 127.0.0.1 --port $Port
} finally {
    Pop-Location
}
