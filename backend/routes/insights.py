"""Diagnostics & Insights routes (Phase 2)."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from db import get_db
from services.diagnostics import build_insights, weekly_series
from services.llm_suggestions import generate_llm_suggestions

router = APIRouter(prefix="/insights", tags=["insights"])


def _today() -> str:
    return datetime.now(timezone.utc).date().isoformat()


@router.get("/{user_id}")
async def get_insights(
    user_id: str,
    date: str | None = Query(None),
    use_llm: bool = Query(True),
) -> dict:
    db = get_db()
    profile = await db.user_profiles.find_one({"id": user_id}, {"_id": 0})
    if not profile:
        raise HTTPException(404, "user not found")

    ctx = await build_insights(db, profile, date or _today())
    if use_llm:
        llm_out = await generate_llm_suggestions(ctx)
        return {**ctx, **llm_out}
    return {
        **ctx,
        "headline": None,
        "suggestions": ctx["fallback_suggestions"],
        "source": "rules",
    }


@router.get("/{user_id}/weekly")
async def get_weekly(user_id: str) -> dict:
    db = get_db()
    profile = await db.user_profiles.find_one({"id": user_id}, {"_id": 0})
    if not profile:
        raise HTTPException(404, "user not found")
    series = await weekly_series(db, user_id)
    return {
        "user_id": user_id,
        "series": series,
        "baseline_kg": profile.get("baseline_daily_kg"),
        "local_average_kg": profile.get("local_average_kg"),
    }
