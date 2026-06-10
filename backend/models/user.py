"""User Profile model — baseline lifestyle data used by diagnostics engine."""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from .base import BaseDocument


class UserProfile(BaseDocument):
    """A user of the carbon footprint platform.

    Baseline + local averages are stored here so the diagnostics engine can
    compare a given day against an individual benchmark and a regional one.
    """

    name: str
    email: Optional[EmailStr] = None
    location: Optional[str] = None  # e.g. "Berlin, DE"
    household_size: int = 1

    # Baseline (kg CO2e / day) — what this user typically emits.
    baseline_daily_kg: float = 16.0
    # Regional average (kg CO2e / day) — pulled from public data, editable.
    local_average_kg: float = 13.0

    # Lifestyle preferences, free-form so the LLM can use them as context.
    transport_preference: Optional[str] = None  # "car", "metro", "bike", ...
    diet_preference: Optional[str] = None  # "omnivore", "vegetarian", "vegan"


class UserProfileCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str
    email: Optional[EmailStr] = None
    location: Optional[str] = None
    household_size: int = 1
    baseline_daily_kg: float = 16.0
    local_average_kg: float = 13.0
    transport_preference: Optional[str] = None
    diet_preference: Optional[str] = None


class UserProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: Optional[str] = None
    email: Optional[EmailStr] = None
    location: Optional[str] = None
    household_size: Optional[int] = None
    baseline_daily_kg: Optional[float] = None
    local_average_kg: Optional[float] = None
    transport_preference: Optional[str] = None
    diet_preference: Optional[str] = None
