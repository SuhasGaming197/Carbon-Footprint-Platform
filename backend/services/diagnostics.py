"""Diagnostics & Insights Engine (Phase 2).

This module is intentionally pure-async + pure-data so its parameters can be
swapped easily — e.g. plug in a different baseline source, or a different
category set, without touching the routes.
"""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase


# ---------------------------------------------------------------------------
# Configurable diagnostic parameters
# ---------------------------------------------------------------------------
DEFAULT_CATEGORIES = ("transit", "diet", "energy", "other")


def today_iso() -> str:
    return datetime.now(timezone.utc).date().isoformat()


def date_range(days: int) -> list[str]:
    today = datetime.now(timezone.utc).date()
    return [(today - timedelta(days=i)).isoformat() for i in range(days - 1, -1, -1)]


# ---------------------------------------------------------------------------
# Aggregation primitives
# ---------------------------------------------------------------------------
async def actions_for_day(db: AsyncIOMotorDatabase, user_id: str, date: str) -> list[dict]:
    cursor = db.daily_actions.find({"user_id": user_id, "date": date}, {"_id": 0})
    return await cursor.to_list(length=500)


async def daily_total(db: AsyncIOMotorDatabase, user_id: str, date: str) -> float:
    pipeline = [
        {"$match": {"user_id": user_id, "date": date}},
        {"$group": {"_id": None, "total": {"$sum": "$kg_co2e"}}},
    ]
    rows = await db.daily_actions.aggregate(pipeline).to_list(length=1)
    return float(rows[0]["total"]) if rows else 0.0


async def daily_breakdown(
    db: AsyncIOMotorDatabase, user_id: str, date: str
) -> dict[str, float]:
    pipeline = [
        {"$match": {"user_id": user_id, "date": date}},
        {"$group": {"_id": "$category", "total": {"$sum": "$kg_co2e"}}},
    ]
    rows = await db.daily_actions.aggregate(pipeline).to_list(length=10)
    breakdown = {cat: 0.0 for cat in DEFAULT_CATEGORIES}
    for r in rows:
        breakdown[r["_id"]] = float(r["total"])
    return breakdown


async def rolling_average(
    db: AsyncIOMotorDatabase, user_id: str, days: int = 7
) -> float:
    """Returns mean kg CO2e/day over the trailing N days (excluding today)."""
    today = datetime.now(timezone.utc).date()
    dates = [(today - timedelta(days=i)).isoformat() for i in range(1, days + 1)]
    pipeline = [
        {"$match": {"user_id": user_id, "date": {"$in": dates}}},
        {"$group": {"_id": "$date", "total": {"$sum": "$kg_co2e"}}},
    ]
    rows = await db.daily_actions.aggregate(pipeline).to_list(length=days)
    if not rows:
        return 0.0
    return sum(r["total"] for r in rows) / days


async def weekly_series(db: AsyncIOMotorDatabase, user_id: str) -> list[dict]:
    dates = date_range(7)
    pipeline = [
        {"$match": {"user_id": user_id, "date": {"$in": dates}}},
        {"$group": {"_id": "$date", "total": {"$sum": "$kg_co2e"}}},
    ]
    rows = await db.daily_actions.aggregate(pipeline).to_list(length=7)
    by_date = {r["_id"]: float(r["total"]) for r in rows}
    return [{"date": d, "kg_co2e": round(by_date.get(d, 0.0), 2)} for d in dates]


# ---------------------------------------------------------------------------
# Insight generation
# ---------------------------------------------------------------------------
def highest_category(breakdown: dict[str, float]) -> str | None:
    if not breakdown:
        return None
    cat, val = max(breakdown.items(), key=lambda kv: kv[1])
    return cat if val > 0 else None


def build_context_summary(
    *,
    profile: dict,
    date: str,
    total: float,
    breakdown: dict[str, float],
    actions: list[dict],
    rolling_avg: float,
) -> dict[str, Any]:
    """Pure function — assembles the structured context the LLM (or rules
    fallback) uses to produce suggestions. Pure so it can be unit-tested.
    """
    top_cat = highest_category(breakdown)
    delta_vs_baseline = round(total - profile.get("baseline_daily_kg", 0.0), 2)
    delta_vs_local = round(total - profile.get("local_average_kg", 0.0), 2)
    delta_vs_rolling = round(total - rolling_avg, 2) if rolling_avg else None

    # Top 3 emitting actions of the day
    sorted_actions = sorted(actions, key=lambda a: a.get("kg_co2e", 0), reverse=True)
    top_actions = [
        {
            "label": a["label"],
            "category": a["category"],
            "kg_co2e": round(a["kg_co2e"], 2),
            "quantity": a.get("quantity", 1.0),
            "unit": a.get("unit", "unit"),
        }
        for a in sorted_actions[:3]
    ]

    return {
        "date": date,
        "user_name": profile.get("name"),
        "location": profile.get("location"),
        "diet_preference": profile.get("diet_preference"),
        "transport_preference": profile.get("transport_preference"),
        "total_kg": round(total, 2),
        "baseline_kg": profile.get("baseline_daily_kg"),
        "local_average_kg": profile.get("local_average_kg"),
        "rolling_7d_avg_kg": round(rolling_avg, 2) if rolling_avg else None,
        "delta_vs_baseline": delta_vs_baseline,
        "delta_vs_local": delta_vs_local,
        "delta_vs_rolling": delta_vs_rolling,
        "category_breakdown": {k: round(v, 2) for k, v in breakdown.items()},
        "highest_category": top_cat,
        "top_actions": top_actions,
    }


def rules_based_suggestions(ctx: dict[str, Any]) -> list[str]:
    """Deterministic fallback used when the LLM is unavailable.

    Keeps the engine usable offline + provides a stable contract for tests.
    """
    suggestions: list[str] = []
    top_cat = ctx.get("highest_category")
    breakdown = ctx.get("category_breakdown") or {}

    if top_cat == "transit" and breakdown.get("transit", 0) > 0:
        suggestions.append(
            f"Your transit emissions led the day at {breakdown['transit']} kg CO2e. "
            "Swapping one car trip for the metro tomorrow could save ~3 kg."
        )
    if top_cat == "diet" and breakdown.get("diet", 0) > 0:
        suggestions.append(
            f"Diet contributed {breakdown['diet']} kg CO2e today. "
            "Replacing one red-meat meal with a vegetarian option saves ~5 kg."
        )
    if top_cat == "energy" and breakdown.get("energy", 0) > 0:
        suggestions.append(
            f"Energy use reached {breakdown['energy']} kg CO2e. "
            "Lower the thermostat by 1°C tomorrow to trim ~1 kg."
        )

    delta = ctx.get("delta_vs_baseline")
    if delta is not None and delta > 0:
        suggestions.append(
            f"You're {round(delta, 1)} kg above your personal baseline today — "
            "small swaps tomorrow will pull you back below it."
        )
    elif delta is not None and delta < 0:
        suggestions.append(
            f"Nice — you're {abs(round(delta, 1))} kg below baseline today. "
            "Keep the streak going by repeating today's lowest-carbon choice."
        )

    if not suggestions:
        suggestions.append(
            "No actions logged yet — log a few of today's transit, diet and energy choices "
            "to unlock tailored suggestions."
        )
    return suggestions[:3]


async def build_insights(
    db: AsyncIOMotorDatabase, profile: dict, date: str
) -> dict[str, Any]:
    """Top-level orchestrator. Returns the structured context plus any
    rules-based suggestions. The LLM endpoint enriches this further.
    """
    user_id = profile["id"]
    actions = await actions_for_day(db, user_id, date)
    breakdown = await daily_breakdown(db, user_id, date)
    total = sum(breakdown.values())
    rolling_avg = await rolling_average(db, user_id, days=7)

    ctx = build_context_summary(
        profile=profile,
        date=date,
        total=total,
        breakdown=breakdown,
        actions=actions,
        rolling_avg=rolling_avg,
    )
    ctx["fallback_suggestions"] = rules_based_suggestions(ctx)
    return ctx
