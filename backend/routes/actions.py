"""Daily Actions Log routes."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException, Query

from db import get_db
from models import (
    ActionCategory,
    DailyAction,
    DailyActionCreate,
)

router = APIRouter(prefix="/actions", tags=["actions"])


@router.post("", response_model=DailyAction)
async def log_action(payload: DailyActionCreate) -> DailyAction:
    db = get_db()

    entry = await db.emissions_entries.find_one(
        {"key": payload.action_key}, {"_id": 0}
    )
    if not entry:
        raise HTTPException(400, f"unknown action_key '{payload.action_key}'")

    date = payload.date or datetime.now(timezone.utc).date().isoformat()
    kg = float(entry["kg_co2e_per_unit"]) * float(payload.quantity)

    action = DailyAction(
        user_id=payload.user_id,
        date=date,
        category=ActionCategory(entry["category"]),
        action_key=entry["key"],
        label=entry["label"],
        quantity=payload.quantity,
        unit=entry["unit"],
        kg_co2e=round(kg, 3),
        note=payload.note,
    )
    await db.daily_actions.insert_one(action.to_mongo())
    return action


@router.get("", response_model=list[DailyAction])
async def list_actions(
    user_id: str = Query(...),
    date: str | None = Query(None),
    limit: int = Query(100, le=500),
) -> list[DailyAction]:
    db = get_db()
    q: dict = {"user_id": user_id}
    if date:
        q["date"] = date
    cursor = db.daily_actions.find(q, {"_id": 0}).sort("created_at", -1).limit(limit)
    docs = await cursor.to_list(length=limit)
    return [DailyAction(**d) for d in docs]


@router.delete("/{action_id}")
async def delete_action(action_id: str) -> dict:
    db = get_db()
    res = await db.daily_actions.delete_one({"id": action_id})
    if res.deleted_count == 0:
        raise HTTPException(404, "action not found")
    return {"deleted": action_id}
