"""Tests for Pydantic validation guards (length caps, range constraints)."""
from __future__ import annotations

import sys
from pathlib import Path

import pytest
from pydantic import ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from models import (  # noqa: E402
    DailyActionCreate,
    EmissionsEntryCreate,
    UserProfileCreate,
)


def test_user_profile_name_max_length():
    with pytest.raises(ValidationError):
        UserProfileCreate(name="x" * 200)


def test_user_profile_baseline_range():
    with pytest.raises(ValidationError):
        UserProfileCreate(name="ok", baseline_daily_kg=-5)
    with pytest.raises(ValidationError):
        UserProfileCreate(name="ok", baseline_daily_kg=99999)


def test_user_profile_household_range():
    with pytest.raises(ValidationError):
        UserProfileCreate(name="ok", household_size=0)
    with pytest.raises(ValidationError):
        UserProfileCreate(name="ok", household_size=999)


def test_action_quantity_must_be_non_negative():
    with pytest.raises(ValidationError):
        DailyActionCreate(user_id="u", action_key="car_petrol_km", quantity=-3)


def test_action_note_truncation_rejects_overlong():
    with pytest.raises(ValidationError):
        DailyActionCreate(
            user_id="u",
            action_key="car_petrol_km",
            quantity=1,
            note="z" * 1000,
        )


def test_emissions_entry_factor_range():
    with pytest.raises(ValidationError):
        EmissionsEntryCreate(
            key="x",
            category="transit",
            label="L",
            unit="km",
            kg_co2e_per_unit=-1,
        )
