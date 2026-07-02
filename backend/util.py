"""Shared helpers for file parsing and JSON-safe DataFrame output."""
from __future__ import annotations
import io
import json

import pandas as pd
from fastapi import HTTPException, UploadFile


def read_upload(file: UploadFile, raw: bytes) -> pd.DataFrame:
    name = (file.filename or "").lower()
    try:
        if name.endswith(".xlsx"):
            return pd.read_excel(io.BytesIO(raw))
        # Real claim exports are frequently latin-1/cp1252, not UTF-8.
        for enc in ("utf-8", "latin-1"):
            try:
                return pd.read_csv(io.BytesIO(raw), encoding=enc)
            except UnicodeDecodeError:
                continue
        return pd.read_csv(io.BytesIO(raw), encoding="latin-1", encoding_errors="replace")
    except Exception as e:  # noqa: BLE001
        raise HTTPException(400, f"Could not parse file: {e}") from e


def jsonable(df: pd.DataFrame) -> list[dict]:
    """JSON-safe records. pandas' to_json handles numpy scalars, NaN/inf (→ null),
    and Timestamps — things that otherwise make response serialization 500."""
    return json.loads(df.to_json(orient="records", date_format="iso"))
