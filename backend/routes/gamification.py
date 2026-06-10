"""Gamification routes (Phase 3)."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from db import get_db
from services.gamification import get_user_stats, MILESTONES, calculate_green_points

router = APIRouter(prefix="/gamification", tags=["gamification"])


@router.get("/{user_id}")
async def get_gamification(user_id: str) -> dict:
    db = get_db()
    profile = await db.user_profiles.find_one({"id": user_id}, {"_id": 0})
    if not profile:
        raise HTTPException(404, "user not found")
    return await get_user_stats(db, profile)


@router.get("/_meta/milestones")
async def list_milestones() -> dict:
    return {"milestones": MILESTONES}


@router.get("/_meta/points-curve")
async def points_curve() -> dict:
    return {
        "sample_points": [
            {"saved_pct": p, "points": calculate_green_points(p)}
            for p in [0, 10, 25, 40, 50, 75, 100]
        ]
    }
