"""Tests for the gamification engine — points curve, milestones, streak."""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.gamification import (  # noqa: E402
    MILESTONES,
    calculate_green_points,
    compute_streak,
    next_milestone,
)


def test_points_zero_or_negative():
    assert calculate_green_points(0) == 0
    assert calculate_green_points(-15) == 0


def test_points_linear_tier():
    assert calculate_green_points(10) == 10
    assert calculate_green_points(25) == 25


def test_points_mid_tier():
    # 50% → 25 + (50-25)*2 = 75
    assert calculate_green_points(50) == 75


def test_points_top_tier_and_cap():
    # 100% → 75 + (100-50)*1.5 = 150
    assert calculate_green_points(100) == 150
    # >100% clamped to 150
    assert calculate_green_points(140) == 150


def test_next_milestone_progression():
    first = next_milestone(0)
    assert first["name"] == MILESTONES[0]["name"]
    assert first["remaining"] == MILESTONES[0]["points"]

    mid = next_milestone(120)
    assert mid["name"] == "Sapling"
    assert mid["remaining"] == 250 - 120
    assert 0 < mid["progress_pct"] <= 100

    capped = next_milestone(999999)
    assert capped["remaining"] == 0
    assert capped["progress_pct"] == 100.0


def test_compute_streak_consecutive_below_baseline():
    from datetime import datetime, timedelta, timezone

    today = datetime.now(timezone.utc).date()
    totals = {
        (today - timedelta(days=0)).isoformat(): 5.0,
        (today - timedelta(days=1)).isoformat(): 7.0,
        (today - timedelta(days=2)).isoformat(): 4.0,
        (today - timedelta(days=3)).isoformat(): 20.0,  # over baseline → break
    }
    assert compute_streak(totals, baseline_kg=10.0) == 3


def test_compute_streak_breaks_on_missing_today():
    from datetime import datetime, timedelta, timezone

    today = datetime.now(timezone.utc).date()
    totals = {
        (today - timedelta(days=1)).isoformat(): 5.0,  # nothing today
    }
    assert compute_streak(totals, baseline_kg=10.0) == 0
