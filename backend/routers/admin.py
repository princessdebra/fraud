"""Admin: user CRUD + feedback stats (admin role required)."""
from __future__ import annotations
from fastapi import APIRouter, Depends, HTTPException

from deps import get_db, require_admin
from database import FraudDetectionDB
from schemas import UserCreate, UserUpdate

router = APIRouter(prefix="/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/users")
def list_users(db: FraudDetectionDB = Depends(get_db)):
    return {"users": db.get_all_users()}


@router.post("/users")
def create_user(body: UserCreate, db: FraudDetectionDB = Depends(get_db)):
    ok = db.create_user(body.email, body.name, body.password, body.role)
    if not ok:
        raise HTTPException(409, "User already exists or could not be created")
    return {"ok": True}


@router.patch("/users/{user_id}")
def update_user(user_id: int, body: UserUpdate, db: FraudDetectionDB = Depends(get_db)):
    ok = db.update_user(
        user_id,
        name=body.name, email=body.email, role=body.role, active=body.active,
    )
    return {"ok": bool(ok)}


@router.delete("/users/{user_id}")
def delete_user(user_id: int, db: FraudDetectionDB = Depends(get_db)):
    ok = db.delete_user(user_id)
    return {"ok": bool(ok)}


@router.get("/feedback-stats")
def feedback_stats(db: FraudDetectionDB = Depends(get_db)):
    return db.get_feedback_stats()
