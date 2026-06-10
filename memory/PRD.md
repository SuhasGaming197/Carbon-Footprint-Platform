# Verdant — Carbon Footprint Awareness Platform

## Original problem statement
Adapt a decentralized diagnostics architecture (originally for air-quality
sensors) into a personal carbon-footprint platform. Delivered across four
phases:

1. **Phase 1** — Core architecture & data models (FastAPI + Pydantic + Mongo).
2. **Phase 2** — Diagnostics & Insights engine that compares a day's log
   against personal baseline, local average, and 7-day rolling mean; surfaces
   the highest-emission category and 2-3 actionable suggestions.
3. **Phase 3** — Gamification: Green Points (based on % saved vs 7-day
   rolling avg), active streak, milestones.
4. **Phase 4** — React + Tailwind dashboard, modular, wired to FastAPI.

## User personas
- **Conscious consumer** — wants to understand & reduce daily emissions
  through small swaps (transit, diet, energy).
- **Demo / hackathon reviewer** — opens the app with zero config and sees a
  fully working end-to-end flow.

## Architecture (built on 2026-06-10)

### Backend (`/app/backend`)
- `server.py` — FastAPI entrypoint; CORS; seeds emissions dict on startup.
- `db.py` — single shared Motor client.
- `models/` — `base.py` (BaseDocument), `user.py`, `actions.py`, `emissions.py`.
- `routes/` — `users.py`, `actions.py`, `emissions.py`, `insights.py`,
  `gamification.py` (all under `/api`).
- `services/diagnostics.py` — pure-data engine: daily breakdown, rolling avg,
  highest-emission category, weekly series, rules-based fallback suggestions.
- `services/gamification.py` — Green Points curve, streak calculation,
  next-milestone lookup (Sprout → Old Growth).
- `services/llm_suggestions.py` — Claude Sonnet 4.5 via `EMERGENT_LLM_KEY`,
  with safe rules fallback.
- `data/emissions_seed.py` — 21 prefilled emission factors (BEIS / EPA).

### Frontend (`/app/frontend`)
- `pages/Dashboard.jsx` — orchestrator (bootstraps demo user, fetches all
  data in parallel, refreshes after each action).
- `components/` — `HeroMetric`, `QuickLogForm`, `InsightsCard`,
  `GamificationPanel`, `RecentActionsLedger`, `WeeklyTrendChart`,
  `BaselineSetup`.
- `lib/api.js` — axios client; uses `REACT_APP_BACKEND_URL`.
- `constants/testIds/dashboard.js` — all data-testid keys.
- Design: vibrant-but-grounded green palette (page #F4F7F0, sage #4F8A3A,
  deep forest #2E5F1F, terracotta accent #D97A4F). Playfair Display +
  Outfit fonts.

## Core requirements (static)
- All routes under `/api`.
- Mongo via `MONGO_URL`; DB name via `DB_NAME`.
- LLM via `EMERGENT_LLM_KEY` (Claude Sonnet 4.5).
- Demo user auto-created at `id="demo-user"` — no auth in Phase 1.
- Diagnostics service exposes a pure `build_context_summary()` function so
  diagnostic parameters can be swapped without touching the route layer.

## What's been implemented (2026-06-10)
- All Phase 1-4 features end-to-end:
  - Pydantic models + CRUD routes for users, actions, emissions.
  - Emissions dictionary auto-seeds 21 entries on startup.
  - Diagnostics engine: daily totals, breakdown, weekly series, rolling avg,
    highest-emission detection, rules-based + LLM-driven suggestions.
  - Gamification engine: Green Points curve, streak, 6-tier milestones.
  - Dashboard UI with hero metric (serif number + sage progress ring),
    invisible-form quick logger, insights card, bento gamification panel,
    weekly trend chart (recharts), benchmark calibration form, today's
    ledger.

## Verified flows
- `POST /api/users/demo` → creates/returns demo user.
- `GET /api/emissions` → 21 seeded entries.
- `POST /api/actions` → logs a daily action with computed kg CO2e.
- `GET /api/insights/{user_id}` → returns context + 2-3 suggestions.
- `GET /api/gamification/{user_id}` → points/streak/milestone.
- Frontend renders fully with the new green palette (verified via screenshot).

## Prioritized backlog
- **P0** — Auth (JWT or Emergent Google login) so multiple users can coexist.
- **P1** — Persistent daily roll-up cache for the gamification engine
  (currently recomputed every request).
- **P1** — Streaming SSE endpoint for LLM suggestions instead of batch JSON.
- **P2** — Mobile-tuned layout review (currently responsive, not native).
- **P2** — Social sharing card for the daily footprint.
- **P2** — Group / household leaderboard, friend streaks.
- **P2** — CSV / Apple Health / Google Fit importers.

## Next tasks
- Add auth (or stay anonymous if user prefers).
- Wire LLM insights to a streaming endpoint and animate token arrival in
  the InsightsCard.
- Add a "today's progress" donut breakdown by category beneath the hero.
