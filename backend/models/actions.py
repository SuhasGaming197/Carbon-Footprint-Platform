"""Daily Actions Log — single ingest unit for user-logged carbon metrics."""
from __future__ import annotations

from enum import Enum
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field

from .base import BaseDocument


class ActionCategory(str, Enum):
    TRANSIT = "transit"
    DIET = "diet"
    ENERGY = "energy"
    OTHER = "other"


class DailyAction(BaseDocument):
    """One logged action — the platform's smallest diagnostic input.

    `kg_co2e` is precomputed at insertion time using the Emissions Dictionary
    so reads/aggregations stay cheap.
    """

    user_id: str
    date: str  # ISO date, "YYYY-MM-DD"
    category: ActionCategory
    action_key: str  # references EmissionsEntry.key
    label: str
    quantity: float = 1.0
    unit: str = "unit"
    kg_co2e: float
    note: Optional[str] = None


class DailyActionCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    user_id: str = Field(..., max_length=100)
    date: Optional[str] = Field(None, max_length=10)  # "YYYY-MM-DD"
    action_key: str = Field(..., max_length=80)
    quantity: float = Field(1.0, ge=0, le=100000)
    note: Optional[str] = Field(None, max_length=500)
