"""User Profile routes."""
from __future__ import annotations

from fastapi import APIRouter, HTTPException

from db import get_db
from models import UserProfile, UserProfileCreate, UserProfileUpdate

router = APIRouter(prefix="/users", tags=["users"])


@router.post("", response_model=UserProfile)
async def create_user(payload: UserProfileCreate) -> UserProfile:
    db = get_db()
    user = UserProfile(**payload.model_dump())
    await db.user_profiles.insert_one(user.to_mongo())
    return user


@router.get("", response_model=list[UserProfile])
async def list_users() -> list[UserProfile]:
    db = get_db()
    docs = await db.user_profiles.find({}, {"_id": 0}).to_list(length=500)
    return [UserProfile(**d) for d in docs]


@router.get("/{user_id}", response_model=UserProfile)
async def get_user(user_id: str) -> UserProfile:
    db = get_db()
    doc = await db.user_profiles.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "user not found")
    return UserProfile(**doc)


@router.patch("/{user_id}", response_model=UserProfile)
async def update_user(user_id: str, payload: UserProfileUpdate) -> UserProfile:
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if updates:
        await db.user_profiles.update_one({"id": user_id}, {"$set": updates})
    doc = await db.user_profiles.find_one({"id": user_id}, {"_id": 0})
    if not doc:
        raise HTTPException(404, "user not found")
    return UserProfile(**doc)


@router.post("/demo", response_model=UserProfile)
async def get_or_create_demo_user() -> UserProfile:
    """Convenience endpoint for the dashboard (no auth in Phase 1)."""
    db = get_db()
    doc = await db.user_profiles.find_one({"id": "demo-user"}, {"_id": 0})
    if doc:
        return UserProfile(**doc)
    user = UserProfile(
        id="demo-user",
        name="Demo User",
        location="Berlin, DE",
        household_size=2,
        baseline_daily_kg=16.0,
        local_average_kg=13.0,
        transport_preference="metro",
        diet_preference="omnivore",
    )
    await db.user_profiles.insert_one(user.to_mongo())
    return user
