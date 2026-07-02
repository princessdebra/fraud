"""App settings + model info."""
from __future__ import annotations
from typing import Any
from fastapi import APIRouter, Depends

from deps import get_db, get_scorer, current_user, require_admin
from database import FraudDetectionDB

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("/model")
def model_info(user=Depends(current_user)):
    return get_scorer().info()


@router.put("")
def save_settings(payload: dict[str, Any], db: FraudDetectionDB = Depends(get_db),
                  user=Depends(require_admin)):
    ok = db.save_settings(payload)
    return {"ok": bool(ok)}
