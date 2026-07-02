"""Per-claim interactions: notes, assignment, reviewer feedback."""
from __future__ import annotations
from fastapi import APIRouter, Depends

from deps import get_db, current_user
from database import FraudDetectionDB
from schemas import NoteIn, AssignmentIn, FeedbackIn

router = APIRouter(prefix="/claims", tags=["claims"])


@router.get("/{visit_id}/notes")
def list_notes(visit_id: str, db: FraudDetectionDB = Depends(get_db), user=Depends(current_user)):
    return {"notes": db.list_notes(visit_id)}


@router.post("/{visit_id}/notes")
def add_note(visit_id: str, body: NoteIn, db: FraudDetectionDB = Depends(get_db), user=Depends(current_user)):
    db.add_note(visit_id, body.text, user["email"])
    return {"ok": True}


@router.post("/{visit_id}/assign")
def assign(visit_id: str, body: AssignmentIn, db: FraudDetectionDB = Depends(get_db), user=Depends(current_user)):
    ok = db.add_assignment(visit_id, body.assignee, body.due_date, user["email"])
    return {"ok": bool(ok)}


@router.post("/{visit_id}/feedback")
def feedback(visit_id: str, body: FeedbackIn, db: FraudDetectionDB = Depends(get_db), user=Depends(current_user)):
    ok = db.add_feedback(
        visit_id, body.verdict, body.comments, user["email"],
        model_flagged=body.model_flagged, model_score=body.model_score,
    )
    return {"ok": bool(ok)}
