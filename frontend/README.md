# Minet Fraud Detection — Web UI

Next.js 14 (App Router, TypeScript, Tailwind) frontend for the fraud detection
platform. It talks to the FastAPI layer in [`../api`](../api), which reuses the
existing Python ML/DB code (`score_runtime.py`, `database.py`).

## Architecture

```
web/  (this app)  ──HTTP──►  api/ (FastAPI)  ──imports──►  score_runtime, database
```

The Next.js dev server proxies `/api/*` to FastAPI (see `next.config.mjs`), so
the browser stays same-origin and the auth JWT rides in an httpOnly cookie.

## Run it (two separate terminals — both keep running)

> Windows PowerShell 5.1 does not support `&&`. Run each line on its own (or
> join with `;`). The commands below are one-per-line so they work everywhere.

**1. API** (from repo root, Python env with the project's deps):

```powershell
pip install -r api/requirements.txt
cd api
uvicorn main:app --reload --port 8000
```

**2. Web** (second terminal, from repo root):

```powershell
cd web
npm install
copy .env.example .env.local
npm run dev
```

Then open http://localhost:3000 and sign in with a database user
(`seed_admin.py` creates one).

## What's implemented

| Area | Status |
|------|--------|
| Auth (JWT), route guard, session restore | ✅ |
| Overview (model info + quickstart) | ✅ |
| Claims: upload → score → risk table → detail drawer | ✅ |
| Claim notes / verdict / assignment | ✅ (wired to API) |
| Admin: user CRUD (add / role / activate / delete) | ✅ |
| Settings: model config | ✅ |
| Categorization: score → group by pattern + provider stats | ✅ (`/categorize`) |
| Evaluation: verdict metrics + precision/recall/F1 + confusion matrix | ✅ (`/evaluation/metrics`) |

## Notes

- **Precision/recall** is computed from reviews that captured the model's decision
  (`model_flagged`, `model_score` on the `feedback` table). New verdicts record this
  automatically; the DB layer adds those columns on startup via an idempotent
  `ALTER TABLE` (see `database._ensure_feedback_columns`). Feedback recorded before
  this change has no model decision, so it's excluded from the classification metrics.
- **Auth** uses an **httpOnly cookie** for the JWT (JS never sees it) plus a
  readable CSRF cookie. State-changing requests echo the CSRF cookie in an
  `X-CSRF-Token` header (double-submit). Bearer-token API clients bypass CSRF and
  still work via the `Authorization` header. Login/logout: `POST /auth/login`,
  `POST /auth/logout`.

### Production checklist
- Set `JWT_SECRET` to a strong random value (env).
- Set `COOKIE_SECURE=true` (requires HTTPS) so cookies aren't sent over http.
- If the API is served cross-site from the web app, set `COOKIE_SAMESITE=none`
  (with `COOKIE_SECURE=true`) and lock `CORS_ORIGINS` to the web origin. Same-origin
  (the dev proxy setup) can stay on the `lax` default.

## Design system

Tokens live in `tailwind.config.ts` — Minet red is an **accent**, neutrals carry
the layout, and fraud risk uses a dedicated sequential scale (`risk.low →
risk.critical`) so color is never the *only* signal. Accessibility baseline:
semantic HTML, visible focus rings, skip link, focus-trapped drawer, reduced-motion
support.
```
