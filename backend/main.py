"""
Minet Fraud Detection — API layer.

Wraps the existing Python ML/DB code (score_runtime, database) behind a REST
API so the Next.js frontend can consume it. Run from the `api/` directory:

    uvicorn main:app --reload --port 8000
"""
from __future__ import annotations
import os

# deps installs the Streamlit shim + sys.path on import; keep it first.
import deps  # noqa: F401

import logging
import traceback

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from fastapi.middleware.cors import CORSMiddleware

_log = logging.getLogger("mfds.api")
_log.setLevel(logging.ERROR)
# Also persist errors to a file so tracebacks can be inspected after the fact.
_fh = logging.FileHandler(os.path.join(os.path.dirname(__file__), "error.log"), encoding="utf-8")
_fh.setFormatter(logging.Formatter("%(asctime)s %(levelname)s %(message)s"))
_log.addHandler(_fh)

from routers import auth, score, claims, admin, settings, categorize, evaluation
from security import ACCESS_COOKIE, CSRF_COOKIE, CSRF_HEADER

app = FastAPI(title="Minet Fraud Detection API", version="1.0.0")

_origins = os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in _origins if o.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

_SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}
_CSRF_EXEMPT = {"/auth/login"}


@app.middleware("http")
async def csrf_protect(request: Request, call_next):
    """Double-submit CSRF check. Only applies to cookie-authenticated,
    state-changing requests — Bearer-token API clients are unaffected."""
    if (
        request.method not in _SAFE_METHODS
        and request.url.path not in _CSRF_EXEMPT
        and request.cookies.get(ACCESS_COOKIE)              # cookie session
        and not request.headers.get("authorization")        # not Bearer auth
    ):
        sent = request.headers.get(CSRF_HEADER)
        expected = request.cookies.get(CSRF_COOKIE)
        if not sent or not expected or sent != expected:
            return JSONResponse({"detail": "CSRF token missing or invalid"}, status_code=403)
    return await call_next(request)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    """Log the full traceback and return the real error to the client, so a 500
    is actionable instead of an opaque 'Internal Server Error'."""
    tb = "".join(traceback.format_exception(type(exc), exc, exc.__traceback__))
    _log.error("Unhandled error on %s %s\n%s", request.method, request.url.path, tb)
    return JSONResponse(
        {"detail": f"{type(exc).__name__}: {exc}"},
        status_code=500,
    )


@app.get("/health", tags=["meta"])
def health():
    return {"status": "ok"}


app.include_router(auth.router)
app.include_router(score.router)
app.include_router(claims.router)
app.include_router(admin.router)
app.include_router(settings.router)
app.include_router(categorize.router)
app.include_router(evaluation.router)
