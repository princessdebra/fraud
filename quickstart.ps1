# Quickstart (Windows / PowerShell) — installs deps and prepares config.
# Does NOT overwrite existing db.env / .env. See SETUP.md for the full flow.
$ErrorActionPreference = "Stop"
Set-Location $PSScriptRoot

function Need($cmd, $hint) {
  if (-not (Get-Command $cmd -ErrorAction SilentlyContinue)) {
    Write-Host "Missing '$cmd'. $hint" -ForegroundColor Red
    exit 1
  }
}
Need python "Install Python 3.11+ from python.org"
Need node   "Install Node 18+ from nodejs.org"
Need npm    "Comes with Node.js"

Write-Host "`n== Backend ==" -ForegroundColor Cyan
Set-Location backend
if (-not (Test-Path ".venv")) { python -m venv .venv }
& ".venv\Scripts\python.exe" -m pip install --upgrade pip
& ".venv\Scripts\python.exe" -m pip install -r requirements.txt
if (-not (Test-Path "db.env")) { Copy-Item "db.env.example" "db.env"; Write-Host "Created backend/db.env  -> EDIT DB_URL" -ForegroundColor Yellow }
if (-not (Test-Path ".env"))   { Copy-Item ".env.example" ".env";   Write-Host "Created backend/.env     -> SET JWT_SECRET" -ForegroundColor Yellow }
Set-Location ..

Write-Host "`n== Frontend ==" -ForegroundColor Cyan
Set-Location frontend
npm install
Set-Location ..

Write-Host "`nDone. Next steps:" -ForegroundColor Green
Write-Host "  1) Edit backend\db.env (DB_URL) and backend\.env (JWT_SECRET)"
Write-Host "  2) cd backend; .venv\Scripts\activate; python seed_admin.py"
Write-Host "  3) Terminal A:  cd backend;  .venv\Scripts\activate;  uvicorn main:app --reload --port 8000"
Write-Host "  4) Terminal B:  cd frontend;  npm run dev"
Write-Host "  5) Open http://localhost:3000"
