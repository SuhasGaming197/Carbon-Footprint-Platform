"""Gamification engine (Phase 3) — Green Points, streaks & milestones.

Pure-functional where possible; data access is restricted to a single
`get_user_stats` orchestrator that hands the calculation off to small helpers.
"""
from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase


# Ordered milestones — first one not yet reached is the "next".
MILESTONES = [
    {"name": "Sprout", "points": 100},
    {"name": "Sapling", "points": 250},
    {"name": "Bloom", "points": 500},
    {"name": "Grove", "points": 1000},
    {"name": "Canopy", "points": 2500},
    {"name": "Old Growth", "points": 5000},
]


def calculate_green_points(saved_pct: float) -> int:
    """Convert a % carbon saved (vs 7-day rolling avg) into Green Points.

    - 0 or negative saving → 0 points
    - 10% saved → 10 points (linear)
    - 50% saved → 75 points (bonus tier above 25%)
    - 100% saved (no carbon today) → 150 points (cap)
    """
    if saved_pct <= 0:
        return 0
    if saved_pct <= 25:
        return int(round(saved_pct * 1.0))
    if saved_pct <= 50:
        return int(round(25 + (saved_pct - 25) * 2.0))  # 75 at 50%
    if saved_pct <= 100:
        return int(round(75 + (saved_pct - 50) * 1.5))  # 150 at 100%
    return 150


def next_milestone(points: int) -> dict[str, Any]:
    for m in MILESTONES:
        if points < m["points"]:
            return {
                "name": m["name"],
                "points": m["points"],
                "remaining": m["points"] - points,
                "progress_pct": round(points / m["points"] * 100, 1),
            }
    last = MILESTONES[-1]
    return {
        "name": last["name"],
        "points": last["points"],
        "remaining": 0,
        "progress_pct": 100.0,
    }


def _date_str(days_ago: int) -> str:
    return (datetime.now(timezone.utc).date() - timedelta(days=days_ago)).isoformat()


async def _daily_totals(
    db: AsyncIOMotorDatabase, user_id: str, days: int
) -> dict[str, float]:
    dates = [_date_str(i) for i in range(days)]
    pipeline = [
        {"$match": {"user_id": user_id, "date": {"$in": dates}}},
        {"$group": {"_id": "$date", "total": {"$sum": "$kg_co2e"}}},
    ]
    rows = await db.daily_actions.aggregate(pipeline).to_list(length=days)
    return {r["_id"]: float(r["total"]) for r in rows}


def compute_streak(daily_totals: dict[str, float], baseline_kg: float) -> int:
    """Count consecutive days (starting today) at or below the baseline."""
    streak = 0
    today = datetime.now(timezone.utc).date()
    for i in range(60):
        d = (today - timedelta(days=i)).isoformat()
        total = daily_totals.get(d)
        if total is None or total > baseline_kg:
            # No log = streak break (today might be lenient; allow if 0)
            if i == 0 and total is None:
                break
            break
        streak += 1
    return streak


async def get_user_stats(
    db: AsyncIOMotorDatabase, profile: dict
) -> dict[str, Any]:
    user_id = profile["id"]
    baseline = float(profile.get("baseline_daily_kg", 16.0))

    totals = await _daily_totals(db, user_id, days=30)

    # 7-day rolling avg (excluding today)
    last7 = [totals.get(_date_str(i), 0.0) for i in range(1, 8)]
    rolling_avg = sum(last7) / 7 if any(last7) else baseline

    today_total = totals.get(_date_str(0), 0.0)
    if rolling_avg > 0:
        saved_pct = max(0.0, (rolling_avg - today_total) / rolling_avg * 100)
    else:
        saved_pct = 0.0
    today_points = calculate_green_points(saved_pct)

    # Total lifetime points: sum of points earned per past day (vs that day's
    # trailing rolling average — but for simplicity we use baseline as the
    # comparator for historical days).
    lifetime_points = today_points
    for i in range(1, 30):
        day_total = totals.get(_date_str(i), 0.0)
        if day_total <= 0 or day_total >= baseline:
            continue
        pct = (baseline - day_total) / baseline * 100
        lifetime_points += calculate_green_points(pct)

    streak = compute_streak(totals, baseline)

    return {
        "user_id": user_id,
        "today_points": today_points,
        "total_points": lifetime_points,
        "active_streak_days": streak,
        "rolling_7d_avg_kg": round(rolling_avg, 2),
        "today_total_kg": round(today_total, 2),
        "saved_pct_vs_rolling": round(saved_pct, 1),
        "next_milestone": next_milestone(lifetime_points),
        "all_milestones": MILESTONES,
    }
