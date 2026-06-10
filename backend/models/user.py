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

    name: str = Field(..., max_length=100)
    email: Optional[EmailStr] = None
    location: Optional[str] = Field(None, max_length=120)
    household_size: int = Field(1, ge=1, le=20)

    # Baseline (kg CO2e / day) — what this user typically emits.
    baseline_daily_kg: float = Field(16.0, ge=0, le=1000)
    # Regional average (kg CO2e / day) — pulled from public data, editable.
    local_average_kg: float = Field(13.0, ge=0, le=1000)

    # Lifestyle preferences, free-form so the LLM can use them as context.
    transport_preference: Optional[str] = Field(None, max_length=50)
    diet_preference: Optional[str] = Field(None, max_length=50)


class UserProfileCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str = Field(..., max_length=100)
    email: Optional[EmailStr] = None
    location: Optional[str] = Field(None, max_length=120)
    household_size: int = Field(1, ge=1, le=20)
    baseline_daily_kg: float = Field(16.0, ge=0, le=1000)
    local_average_kg: float = Field(13.0, ge=0, le=1000)
    transport_preference: Optional[str] = Field(None, max_length=50)
    diet_preference: Optional[str] = Field(None, max_length=50)


class UserProfileUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: Optional[str] = Field(None, max_length=100)
    email: Optional[EmailStr] = None
    location: Optional[str] = Field(None, max_length=120)
    household_size: Optional[int] = Field(None, ge=1, le=20)
    baseline_daily_kg: Optional[float] = Field(None, ge=0, le=1000)
    local_average_kg: Optional[float] = Field(None, ge=0, le=1000)
    transport_preference: Optional[str] = Field(None, max_length=50)
    diet_preference: Optional[str] = Field(None, max_length=50)
