"""Pure-function tests for the diagnostics engine.

These cover the deterministic surface area (no Mongo / no LLM) so the engine
can be regression-tested in CI without any external dependencies.
"""
from __future__ import annotations

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from services.diagnostics import (  # noqa: E402
    build_context_summary,
    date_range,
    highest_category,
    rules_based_suggestions,
)


def test_date_range_length_and_order():
    dates = date_range(7)
    assert len(dates) == 7
    # Sorted ascending (oldest first → today last)
    assert dates == sorted(dates)


def test_highest_category_picks_max():
    assert highest_category({"transit": 5.0, "diet": 2.0, "energy": 1.0}) == "transit"
    assert highest_category({"transit": 0, "diet": 0, "energy": 0}) is None
    assert highest_category({}) is None


def test_build_context_summary_shape():
    profile = {
        "id": "u1",
        "name": "Test",
        "baseline_daily_kg": 10.0,
        "local_average_kg": 8.0,
    }
    breakdown = {"transit": 4.0, "diet": 2.0, "energy": 1.0, "other": 0.0}
    actions = [
        {"label": "Bus", "category": "transit", "kg_co2e": 4.0, "quantity": 30, "unit": "km"},
        {"label": "Vegan meal", "category": "diet", "kg_co2e": 0.4, "quantity": 1, "unit": "meal"},
    ]
    ctx = build_context_summary(
        profile=profile,
        date="2026-06-10",
        total=7.0,
        breakdown=breakdown,
        actions=actions,
        rolling_avg=9.0,
    )
    assert ctx["total_kg"] == 7.0
    assert ctx["delta_vs_baseline"] == -3.0
    assert ctx["delta_vs_local"] == -1.0
    assert ctx["delta_vs_rolling"] == -2.0
    assert ctx["highest_category"] == "transit"
    assert len(ctx["top_actions"]) == 2
    assert ctx["top_actions"][0]["label"] == "Bus"


def test_rules_suggestions_transit_callout():
    ctx = {
        "highest_category": "transit",
        "category_breakdown": {"transit": 6.0, "diet": 0, "energy": 0},
        "delta_vs_baseline": 2.5,
    }
    out = rules_based_suggestions(ctx)
    assert any("transit" in s.lower() for s in out)
    assert any("above your personal baseline" in s for s in out)
    assert len(out) <= 3


def test_rules_suggestions_empty_state():
    ctx = {
        "highest_category": None,
        "category_breakdown": {},
        "delta_vs_baseline": None,
    }
    out = rules_based_suggestions(ctx)
    assert len(out) == 1
    assert "log" in out[0].lower()


def test_rules_suggestions_below_baseline_praise():
    ctx = {
        "highest_category": "diet",
        "category_breakdown": {"diet": 0.4, "transit": 0, "energy": 0},
        "delta_vs_baseline": -5.6,
    }
    out = rules_based_suggestions(ctx)
    assert any("below baseline" in s for s in out)
