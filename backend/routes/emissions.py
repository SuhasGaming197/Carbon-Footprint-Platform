"""Emissions Dictionary routes."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query

from db import get_db
from models import EmissionsEntry, EmissionsEntryCreate

router = APIRouter(prefix="/emissions", tags=["emissions"])


@router.get("", response_model=list[EmissionsEntry])
async def list_emissions(
    category: str | None = Query(None),
) -> list[EmissionsEntry]:
    db = get_db()
    q: dict = {}
    if category:
        q["category"] = category
    docs = await db.emissions_entries.find(q, {"_id": 0}).to_list(length=500)
    return [EmissionsEntry(**d) for d in docs]


@router.post("", response_model=EmissionsEntry)
async def create_emissions(payload: EmissionsEntryCreate) -> EmissionsEntry:
    db = get_db()
    existing = await db.emissions_entries.find_one({"key": payload.key})
    if existing:
        raise HTTPException(409, "key already exists")
    entry = EmissionsEntry(**payload.model_dump())
    await db.emissions_entries.insert_one(entry.to_mongo())
    return entry


@router.get("/{key}", response_model=EmissionsEntry)
async def get_emissions(key: str) -> EmissionsEntry:
    db = get_db()
    doc = await db.emissions_entries.find_one({"key": key}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "emissions entry not found")
    return EmissionsEntry(**doc)
