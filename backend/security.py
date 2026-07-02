"""JWT issue/verify + cookie/CSRF config for the API."""
from __future__ import annotations
import os
import secrets
import datetime as dt
from typing import Any, Optional

import jwt  # PyJWT

JWT_SECRET = os.getenv("JWT_SECRET", "dev-insecure-change-me")
JWT_ALG = "HS256"
JWT_TTL_HOURS = int(os.getenv("JWT_TTL_HOURS", "12"))

# --- Cookie / CSRF config ---
ACCESS_COOKIE = "access_token"          # httpOnly — holds the JWT
CSRF_COOKIE = "csrf_token"              # readable by JS for the double-submit
CSRF_HEADER = "x-csrf-token"
COOKIE_MAX_AGE = JWT_TTL_HOURS * 3600
# Secure requires HTTPS; off by default so dev over http works. Turn on in prod.
COOKIE_SECURE = os.getenv("COOKIE_SECURE", "false").lower() == "true"
COOKIE_SAMESITE = os.getenv("COOKIE_SAMESITE", "lax")


def new_csrf_token() -> str:
    return secrets.token_urlsafe(32)


def create_token(user: dict[str, Any]) -> str:
    now = dt.datetime.now(dt.timezone.utc)
    payload = {
        "sub": str(user["id"]),
        "email": user["email"],
        "name": user.get("name"),
        "role": user.get("role", "analyst"),
        "iat": now,
        "exp": now + dt.timedelta(hours=JWT_TTL_HOURS),
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def decode_token(token: str) -> Optional[dict[str, Any]]:
    try:
        return jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
    except jwt.PyJWTError:
        return None
