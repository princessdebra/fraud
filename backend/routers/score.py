"""Scoring: accept a CSV/XLSX upload, return scored claims + summary."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File

from deps import get_scorer, current_user
from schemas import ScoreResponse, ScoreSummary
from util import read_upload, jsonable

router = APIRouter(prefix="/score", tags=["score"])

# Return all flagged claims (the reviewable set) so the UI can filter/paginate
# across them, with a safety cap for pathologically large uploads.
MAX_ROWS = 20000


@router.post("", response_model=ScoreResponse)
async def score(file: UploadFile = File(...), user=Depends(current_user)):
    raw = await file.read()
    if not raw:
        raise HTTPException(400, "Empty file")
    df = read_upload(file, raw)

    scorer = get_scorer()
    try:
        # We return the flagged rows, so explain exactly those.
        out = scorer.score(df, explain_flagged_only=True)
    except ValueError as e:
        raise HTTPException(422, str(e)) from e
    except Exception as e:  # noqa: BLE001
        raise HTTPException(500, f"Scoring failed: {e}") from e

    try:
        total = int(len(out))
        flagged = int(out["needs_review"].sum()) if "needs_review" in out else 0
        summary = ScoreSummary(
            total=total,
            flagged=flagged,
            review_rate=round(flagged / total, 4) if total else 0.0,
            threshold=float(getattr(scorer, "threshold", 0.0)),
            model_version=str(getattr(scorer, "version", "v?")),
        )
        # Riskiest first; return the flagged (reviewable) claims, capped for safety.
        if "combined_anomaly_score" in out:
            out = out.sort_values("combined_anomaly_score", ascending=False)
        subset = out[out["needs_review"] == 1] if "needs_review" in out else out
        capped = subset.head(MAX_ROWS)
        return ScoreResponse(
            summary=summary,
            columns=list(capped.columns),
            rows=jsonable(capped),
        )
    except Exception as e:  # noqa: BLE001 — surface the real cause, not a bare 500
        raise HTTPException(500, f"Failed to build response: {e}") from e
