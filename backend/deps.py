"""Shared singletons and FastAPI dependencies."""
from __future__ import annotations
import sys
from functools import lru_cache
from pathlib import Path
from typing import Any

# Install the Streamlit shim BEFORE importing any UI-era module.
from streamlit_shim import install as _install_shim
_install_shim()

# Make the project root importable (score_runtime, database live one level up).
_ROOT = Path(__file__).resolve().parent
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

# database.py does load_dotenv("db.env") with a RELATIVE path, which misses the
# root file when uvicorn runs from api/ — causing a silent SQLite fallback.
# Load it from the project root here, before database is imported.
from dotenv import load_dotenv  # noqa: E402
load_dotenv(_ROOT / "db.env")
load_dotenv(_ROOT / ".env")

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials

from database import FraudDetectionDB  # noqa: E402
from security import decode_token, ACCESS_COOKIE  # noqa: E402

_bearer = HTTPBearer(auto_error=False)


@lru_cache(maxsize=1)
def get_db() -> FraudDetectionDB:
    return FraudDetectionDB()


@lru_cache(maxsize=1)
def get_scorer():
    """Lazily construct the anomaly scorer (loads model artifacts once)."""
    from score_runtime import StableAnomalyScorer
    models = _ROOT / "models"
    return StableAnomalyScorer(
        model_path=str(models / "anomaly_v1.joblib"),
        tuning_path=str(models / "tuning_v1.json"),
        ae_path=str(models / "autoencoder_v1.pt"),
    )


def current_user(
    request: Request,
    creds: HTTPAuthorizationCredentials | None = Depends(_bearer),
) -> dict[str, Any]:
    # Prefer the httpOnly cookie (browser); fall back to Bearer (API clients).
    token = request.cookies.get(ACCESS_COOKIE)
    if not token and creds is not None:
        token = creds.credentials
    if not token:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Not authenticated")
    payload = decode_token(token)
    if not payload:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token")
    return payload


def require_admin(user: dict[str, Any] = Depends(current_user)) -> dict[str, Any]:
    if user.get("role") != "admin":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Admin role required")
    return user
