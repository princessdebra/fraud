"""Evaluation: model-performance signals derived from analyst feedback."""
from __future__ import annotations

from collections import Counter

from fastapi import APIRouter, Depends

from deps import get_db, current_user
from database import FraudDetectionDB

router = APIRouter(prefix="/evaluation", tags=["evaluation"])

_FRAUD_VERDICTS = {"fraud", "confirmed", "confirmed_fraud", "true_positive"}


@router.get("/metrics")
def metrics(db: FraudDetectionDB = Depends(get_db), user=Depends(current_user)):
    fb = db.get_feedback_stats()
    if fb is None or fb.empty:
        return {"total_reviewed": 0, "verdicts": [], "reviewers": [], "timeline": []}

    verdicts_raw = [str(v).strip().lower() for v in fb["verdict"].fillna("")]
    total = len(verdicts_raw)
    confirmed = sum(1 for v in verdicts_raw if v in _FRAUD_VERDICTS)

    verdicts = [{"verdict": k or "unspecified", "count": v}
                for k, v in Counter(verdicts_raw).most_common()]
    reviewers = [{"reviewer": k, "count": v}
                 for k, v in Counter(fb["reviewer"].fillna("unknown")).most_common(10)]

    timeline: list[dict] = []
    if "feedback_date" in fb:
        dates = fb["feedback_date"].dropna()
        try:
            days = dates.dt.date.astype(str)
        except Exception:  # noqa: BLE001 — not a datetime column
            days = dates.astype(str).str.slice(0, 10)
        timeline = [{"date": d, "count": c} for d, c in sorted(Counter(days).items())]

    return {
        "total_reviewed": total,
        "confirmed_fraud": confirmed,
        "confirmed_rate": round(confirmed / total, 4) if total else 0.0,
        "verdicts": verdicts,
        "reviewers": reviewers,
        "timeline": timeline,
        "classification": _classification(fb, verdicts_raw),
    }


def _classification(fb, verdicts_raw) -> dict | None:
    """Confusion matrix + precision/recall over reviews that captured the
    model's decision. Prediction = model_flagged; truth = fraud verdict.
    Returns None when no reviews have a recorded model decision yet."""
    if "model_flagged" not in fb:
        return None
    flags = fb["model_flagged"]
    labeled = flags.notna()
    n = int(labeled.sum())
    if n == 0:
        return None

    tp = fp = fn = tn = 0
    for is_flagged, verdict in zip(flags[labeled], (v for v, keep in zip(verdicts_raw, labeled) if keep)):
        pred = bool(is_flagged)
        truth = verdict in _FRAUD_VERDICTS
        if pred and truth:
            tp += 1
        elif pred and not truth:
            fp += 1
        elif not pred and truth:
            fn += 1
        else:
            tn += 1

    precision = tp / (tp + fp) if (tp + fp) else None
    recall = tp / (tp + fn) if (tp + fn) else None
    f1 = (
        2 * precision * recall / (precision + recall)
        if precision and recall
        else None
    )
    return {
        "labeled": n,
        "confusion": {"tp": tp, "fp": fp, "fn": fn, "tn": tn},
        "precision": round(precision, 4) if precision is not None else None,
        "recall": round(recall, 4) if recall is not None else None,
        "f1": round(f1, 4) if f1 is not None else None,
    }
