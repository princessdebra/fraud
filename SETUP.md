# Setup — from zero to running

Get the app running on a fresh machine. Two services: **backend** (FastAPI, port
8000) and **frontend** (Next.js, port 3000).

## Prerequisites

Install these first:

| Tool | Version | Check |
|------|---------|-------|
| Python | 3.11+ | `python --version` |
| Node.js | 18+ | `node --version` |
| MySQL | 8+ (server running) | `mysql --version` |
| Git | any | `git --version` |

> **Why MySQL?** The schema uses MySQL types and there's no bundled database (real
> data is never committed). The DB starts **empty** — the app creates its own
> tables on first run.

## 1. Clone

```bash
git clone https://github.com/princessdebra/fraud.git
cd fraud
```

## 2. Create the database (one time)

Open a MySQL shell (`mysql -u root -p`) and run:

```sql
CREATE DATABASE fraud_app CHARACTER SET utf8mb4;
CREATE USER 'fraud_user'@'localhost' IDENTIFIED BY 'change_this_password';
GRANT ALL PRIVILEGES ON fraud_app.* TO 'fraud_user'@'localhost';
FLUSH PRIVILEGES;
```

## 3. Run the quickstart script

Installs backend + frontend dependencies and creates config files from templates.

**Windows (PowerShell):**
```powershell
.\quickstart.ps1
```

**macOS / Linux:**
```bash
bash quickstart.sh
```

## 4. Fill in your secrets

Edit **`backend/db.env`** — set `DB_URL` to match step 2:
```
DB_URL=mysql+pymysql://fraud_user:change_this_password@localhost:3306/fraud_app
```
Edit **`backend/.env`** — set a strong `JWT_SECRET`.

## 5. Seed the admin user

```bash
cd backend
python seed_admin.py          # creates admin@minet.com / ChangeMe!123
cd ..
```

## 6. Run it (two terminals)

**Terminal 1 — backend:**
```bash
cd backend
# activate the venv the script created:
#   Windows:  .venv\Scripts\activate
#   mac/Linux: source .venv/bin/activate
uvicorn main:app --reload --port 8000
```

**Terminal 2 — frontend:**
```bash
cd frontend
npm run dev
```

Open **http://localhost:3000**, sign in with the seeded admin, and change the
password. Upload a claims CSV in the **Claims** tab to score it.

## Troubleshooting

- **`Can't render element of type LONGTEXT` / SQLite errors** — `DB_URL` isn't set,
  so it fell back to SQLite. Fill in `backend/db.env` (step 4).
- **`Access denied` / can't connect** — MySQL isn't running, or the user/password
  in `DB_URL` don't match step 2.
- **Login fails** — run `python seed_admin.py` (step 5), or the DB user/password is wrong.
- **PowerShell: `&&` is not valid** — run each command on its own line.
