"""Auth: login/logout via httpOnly cookie + CSRF, backed by FraudDetectionDB."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException, Response, status

from deps import get_db, current_user
from database import FraudDetectionDB
from security import (
    create_token, new_csrf_token,
    ACCESS_COOKIE, CSRF_COOKIE, COOKIE_MAX_AGE, COOKIE_SECURE, COOKIE_SAMESITE,
)
from schemas import LoginRequest, TokenResponse, UserOut

router = APIRouter(prefix="/auth", tags=["auth"])


def _set_auth_cookies(resp: Response, token: str) -> None:
    resp.set_cookie(
        ACCESS_COOKIE, token, max_age=COOKIE_MAX_AGE, httponly=True,
        secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, path="/",
    )
    # CSRF cookie is intentionally readable by JS (double-submit pattern).
    resp.set_cookie(
        CSRF_COOKIE, new_csrf_token(), max_age=COOKIE_MAX_AGE, httponly=False,
        secure=COOKIE_SECURE, samesite=COOKIE_SAMESITE, path="/",
    )


@router.post("/login", response_model=TokenResponse)
def login(body: LoginRequest, response: Response, db: FraudDetectionDB = Depends(get_db)):
    user = db.verify_user(body.email, body.password)
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid email or password")
    token = create_token(user)
    _set_auth_cookies(response, token)
    db.audit(user["email"], "login", {"via": "api"})
    # Token is also returned for non-browser API clients (Bearer auth).
    return TokenResponse(token=token, user=UserOut(**user))


@router.post("/logout")
def logout(response: Response):
    response.delete_cookie(ACCESS_COOKIE, path="/")
    response.delete_cookie(CSRF_COOKIE, path="/")
    return {"ok": True}


@router.get("/me", response_model=UserOut)
def me(user=Depends(current_user)):
    return UserOut(
        id=int(user["sub"]),
        email=user["email"],
        name=user.get("name"),
        role=user.get("role", "analyst"),
    )
