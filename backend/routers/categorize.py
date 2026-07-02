"""Categorization: group flagged claims by fraud pattern.

Two entry points:
- POST /categorize        — score an uploaded file, then categorize (standalone).
- POST /categorize/rows   — categorize already-scored rows (no re-scoring), used
                            when the frontend already has a scan in memory.
"""
from __future__ import annotations

from collections import Counter

import pandas as pd
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from deps import get_scorer, current_user
from util import read_upload, jsonable
from schemas import CategorizeRowsIn
from categorization import categorize_claims, analyze_provider_fraud

router = APIRouter(prefix="/categorize", tags=["categorize"])

_EMPTY = {"summary": {"flagged": 0, "by_category": [], "by_priority": []}, "providers": [], "rows": []}
_PRIORITY_ORDER = ["Immediate Review", "High Priority", "Standard Review", "Low Priority"]


def _only_flagged(df: pd.DataFrame) -> pd.DataFrame:
    if "needs_review" in df.columns:
        return df[df["needs_review"].isin([1, True, "1"])]
    return df


def _build_response(flagged: pd.DataFrame) -> dict:
    if flagged.empty:
        return _EMPTY
    cat = categorize_claims(flagged)

    by_category = [{"category": k, "count": v}
                   for k, v in Counter(cat["primary_category"]).most_common()]
    pri_counts = Counter(cat["review_priority"])
    by_priority = [{"priority": p, "count": int(pri_counts.get(p, 0))} for p in _PRIORITY_ORDER]

    try:
        providers = analyze_provider_fraud(cat)
        provider_rows = jsonable(providers.head(15)) if not providers.empty else []
    except Exception:  # noqa: BLE001 — provider columns may be absent
        provider_rows = []

    return {
        "summary": {"flagged": int(len(cat)), "by_category": by_category, "by_priority": by_priority},
        "providers": provider_rows,
        "rows": jsonable(cat),
    }


@router.post("")
async def categorize(file: UploadFile = File(...), user=Depends(current_user)):
    raw = await file.read()
    if not raw:
        raise HTTPException(400, "Empty file")
    df = read_upload(file, raw)
    try:
        # explanations aren't used by categorization → skip that loop entirely.
        scored = get_scorer().score(df, explain_top_n=0)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(500, f"Scoring failed: {e}") from e
    return _build_response(_only_flagged(scored))


@router.post("/rows")
def categorize_rows(body: CategorizeRowsIn, user=Depends(current_user)):
    """Categorize rows the client already scored — no model pass."""
    if not body.rows:
        return _EMPTY
    df = pd.DataFrame(body.rows)
    return _build_response(_only_flagged(df))
