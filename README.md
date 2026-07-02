# Minet Fraud Detection

Insurance claim fraud detection and review platform.

- **`backend/`** — FastAPI service wrapping the anomaly-scoring model and MySQL data layer.
- **`frontend/`** — Next.js 14 (TypeScript, Tailwind) web UI.

```
frontend/ (Next.js)  ──HTTP /api/*──►  backend/ (FastAPI)  ──►  model + MySQL
```

> **New machine?** Follow [SETUP.md](SETUP.md) — copy-paste from zero, plus a
> `quickstart` script for Windows and macOS/Linux.

The frontend dev server proxies `/api/*` to the backend (see
`frontend/next.config.mjs`), so the browser stays same-origin. Auth is a JWT in
an **httpOnly cookie** plus a double-submit **CSRF** token.

## Backend — run it

Requires Python 3.11+ and a reachable MySQL database.

```bash
cd backend
python -m venv .venv && . .venv/Scripts/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt

cp db.env.example db.env      # fill in DB_URL + keys
cp .env.example .env          # set JWT_SECRET etc.  (export these vars before running)

python seed_admin.py          # creates admin@minet.com / ChangeMe!123
uvicorn main:app --reload --port 8000
```

> Windows PowerShell does not support `&&` — run each line separately.

## Frontend — run it

```bash
cd frontend
npm install
npm run dev                   # http://localhost:3000
```

Open http://localhost:3000 and sign in with the seeded admin (change the
password after first login).

## Security notes

- **No secrets or member data are committed.** `db.env`, `.env`, `*.db`,
  session files, and all `*.csv`/`*.xlsx` (real claims/PII) are git-ignored.
  Use the `*.example` templates.
- Before production: set a strong `JWT_SECRET`, `COOKIE_SECURE=true` (HTTPS),
  and lock `CORS_ORIGINS` to your web origin.

## Features

Overview · Claims (upload → score → risk table → review drawer) · Categorization
(fraud-pattern grouping) · Evaluation (precision/recall + confusion matrix from
analyst verdicts) · Admin (user CRUD) · Settings.
