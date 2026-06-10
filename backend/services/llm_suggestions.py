"""LLM-powered suggestion generator.

Wraps Claude Sonnet 4.5 via the EMERGENT_LLM_KEY. Falls back to deterministic
rules from `diagnostics.rules_based_suggestions` if the LLM call fails so the
endpoint never blocks the dashboard.
"""
from __future__ import annotations

import json
import logging
import os
import re
import uuid
from typing import Any

from emergentintegrations.llm.chat import LlmChat, UserMessage

from .diagnostics import rules_based_suggestions

logger = logging.getLogger(__name__)


SYSTEM_MESSAGE = (
    "You are a calm, encouraging climate coach for a personal carbon footprint app. "
    "You give 2-3 short, concrete, context-aware suggestions to reduce tomorrow's footprint. "
    "Each suggestion MUST: (1) reference the user's actual data, (2) name a specific swap, "
    "(3) estimate kg CO2e saved when reasonable. Never lecture. Never moralise. "
    "Output STRICT JSON with this shape: "
    '{"headline": "<one-line summary of today>", '
    '"suggestions": ["...", "...", "..."]}. '
    "No prose outside the JSON."
)


def _sanitise_ctx(ctx: dict[str, Any]) -> dict[str, Any]:
    """Cap string lengths + strip control characters before forwarding to the
    LLM. Prevents prompt-injection via long user-controlled fields and keeps
    the token budget predictable.
    """
    def _clean(v: Any, limit: int = 200) -> Any:
        if isinstance(v, str):
            cleaned = "".join(ch for ch in v if ch.isprintable() or ch in " \t")
            return cleaned[:limit]
        if isinstance(v, list):
            return [_clean(x, limit) for x in v[:50]]
        if isinstance(v, dict):
            return {k: _clean(val, limit) for k, val in v.items()}
        return v

    return _clean(ctx)


def _build_user_prompt(ctx: dict[str, Any]) -> str:
    safe = _sanitise_ctx(ctx)
    return (
        "Here is today's carbon footprint context for the user. Generate the JSON.\n\n"
        f"{json.dumps(safe, indent=2)}"
    )


def _parse_json_block(text: str) -> dict[str, Any] | None:
    """Best-effort JSON extraction — the model may wrap the JSON in fences."""
    if not text:
        return None
    text = text.strip()
    if text.startswith("```"):
        text = re.sub(r"^```(?:json)?\s*", "", text)
        text = re.sub(r"\s*```$", "", text)
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", text, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                return None
    return None


async def generate_llm_suggestions(ctx: dict[str, Any]) -> dict[str, Any]:
    """Returns {"headline": str, "suggestions": [str, ...], "source": "llm"|"rules"}."""
    api_key = os.environ.get("EMERGENT_LLM_KEY")
    fallback = {
        "headline": _fallback_headline(ctx),
        "suggestions": ctx.get("fallback_suggestions") or rules_based_suggestions(ctx),
        "source": "rules",
    }
    if not api_key:
        logger.warning("EMERGENT_LLM_KEY not set; using rules fallback.")
        return fallback

    try:
        chat = LlmChat(
            api_key=api_key,
            session_id=f"insights-{ctx.get('user_name','user')}-{uuid.uuid4().hex[:8]}",
            system_message=SYSTEM_MESSAGE,
        ).with_model("anthropic", "claude-sonnet-4-5-20250929")

        user_msg = UserMessage(text=_build_user_prompt(ctx))
        response = await chat.send_message(user_msg)
        text = response if isinstance(response, str) else str(response)
        parsed = _parse_json_block(text)
        if not parsed or "suggestions" not in parsed:
            logger.warning("LLM response unparseable; using rules fallback.")
            return fallback

        suggestions = [str(s).strip() for s in parsed.get("suggestions", []) if s][:3]
        if not suggestions:
            return fallback
        return {
            "headline": str(parsed.get("headline") or _fallback_headline(ctx)),
            "suggestions": suggestions,
            "source": "llm",
        }
    except Exception as e:  # noqa: BLE001
        logger.exception("LLM suggestion call failed: %s", e)
        return fallback


def _fallback_headline(ctx: dict[str, Any]) -> str:
    total = ctx.get("total_kg") or 0
    baseline = ctx.get("baseline_kg") or 0
    if total == 0:
        return "Quiet day — log a few actions to see your footprint."
    if baseline and total < baseline:
        return f"{total} kg CO2e today — below your {baseline} kg baseline."
    if baseline:
        return f"{total} kg CO2e today — above your {baseline} kg baseline."
    return f"{total} kg CO2e logged today."
