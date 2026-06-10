"""Emissions Dictionary — static mapping of actions to kg CO2e factors.

All factors are sourced from public datasets (UK BEIS / EPA / Our World In
Data). Values are best-effort averages; they can be overridden per region by
seeding additional entries.
"""
from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, ConfigDict

from .base import BaseDocument


class EmissionsEntry(BaseDocument):
    key: str  # unique slug, e.g. "car_petrol_km"
    category: str  # matches ActionCategory values
    label: str
    unit: str  # "km", "meal", "kWh", ...
    kg_co2e_per_unit: float
    description: Optional[str] = None


class EmissionsEntryCreate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    key: str
    category: str
    label: str
    unit: str
    kg_co2e_per_unit: float
    description: Optional[str] = None
