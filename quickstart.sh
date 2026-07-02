#!/usr/bin/env bash
# Quickstart (macOS / Linux) — installs deps and prepares config.
# Does NOT overwrite existing db.env / .env. See SETUP.md for the full flow.
set -e
cd "$(dirname "$0")"

need() { command -v "$1" >/dev/null 2>&1 || { echo "Missing '$1'. $2"; exit 1; }; }
need python3 "Install Python 3.11+"
need node    "Install Node 18+"
need npm     "Comes with Node.js"

echo ""
echo "== Backend =="
cd backend
[ -d .venv ] || python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install -r requirements.txt
[ -f db.env ] || { cp db.env.example db.env; echo "Created backend/db.env  -> EDIT DB_URL"; }
[ -f .env ]   || { cp .env.example .env;     echo "Created backend/.env     -> SET JWT_SECRET"; }
cd ..

echo ""
echo "== Frontend =="
cd frontend
npm install
cd ..

cat <<'EOF'

Done. Next steps:
  1) Edit backend/db.env (DB_URL) and backend/.env (JWT_SECRET)
  2) cd backend && source .venv/bin/activate && python seed_admin.py
  3) Terminal A:  cd backend  && source .venv/bin/activate && uvicorn main:app --reload --port 8000
  4) Terminal B:  cd frontend && npm run dev
  5) Open http://localhost:3000
EOF
