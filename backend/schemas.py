"""Pydantic request/response models."""
from __future__ import annotations
from typing import Any, Optional
from pydantic import BaseModel, EmailStr


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserOut(BaseModel):
    id: int
    email: str
    name: Optional[str] = None
    role: str = "analyst"


class TokenResponse(BaseModel):
    token: str
    user: UserOut


class ScoreSummary(BaseModel):
    total: int
    flagged: int
    review_rate: float
    threshold: float
    model_version: str


class ScoreResponse(BaseModel):
    summary: ScoreSummary
    columns: list[str]
    rows: list[dict[str, Any]]


class CategorizeRowsIn(BaseModel):
    rows: list[dict[str, Any]]


class NoteIn(BaseModel):
    text: str


class AssignmentIn(BaseModel):
    assignee: str
    due_date: str


class FeedbackIn(BaseModel):
    verdict: str
    comments: str = ""
    model_flagged: Optional[bool] = None
    model_score: Optional[float] = None


class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str = "analyst"


class UserUpdate(BaseModel):
    name: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    active: Optional[bool] = None
