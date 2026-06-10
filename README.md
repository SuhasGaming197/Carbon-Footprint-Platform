# Verdant — Carbon Footprint Awareness Platform

A personal carbon-footprint dashboard that adapts a decentralized diagnostics
architecture (originally for air-quality sensors) to track user-logged daily
emissions. Built across four phases: data models → diagnostics engine →
gamification → React dashboard with shareable daily cards.

---

## Stack

- **Backend** — FastAPI + Motor (async Mongo) + Pydantic v2.
- **LLM** — Claude Sonnet 4.5 via Emergent universal key, with a deterministic
  rules-engine fallback so the suggestions panel never blocks the dashboard.
- **Frontend** — React 19 + Tailwind + Recharts + html-to-image (share cards).
- **Database** — MongoDB.

## Directory layout

```
backend/
├── server.py              FastAPI entrypoint, CORS, startup seeder
├── db.py                  Shared Motor client
├── models/                Pydantic documents (User, DailyAction, EmissionsEntry)
├── routes/                /api routers (users, actions, emissions, insights, gamification)
├── services/
│   ├── diagnostics.py     Daily totals, breakdown, rolling avg, suggestions
│   ├── gamification.py    Green Points curve, streak, milestones
│   └── llm_suggestions.py Claude 4.5 wrapper with sanitised prompt + fallback
├── data/emissions_seed.py 21 prefilled emission factors (BEIS / EPA / OWiD)
└── tests/                 pytest unit tests (engines + Pydantic guards)

frontend/src/
├── pages/Dashboard.jsx
├── components/
│   ├── HeroMetric.jsx           Serif total + sage progress ring
│   ├── QuickLogForm.jsx         "Invisible form" action logger
│   ├── InsightsCard.jsx         LLM / rules suggestions
│   ├── GamificationPanel.jsx    Points · Streak · Next milestone
│   ├── RecentActionsLedger.jsx  Today's log
│   ├── WeeklyTrendChart.jsx     Recharts 7-day area chart
│   ├── BaselineSetup.jsx        Personal + local average calibration
│   ├── ShareableFootprintCard.jsx  1080×1080 share card layout
│   └── ShareDialog.jsx          Preview + Copy / Download / Native share
└── lib/api.js                   axios client (uses REACT_APP_BACKEND_URL)
```

## Environment variables

`backend/.env`

| Key | Purpose |
|---|---|
| `MONGO_URL` | Mongo connection string. |
| `DB_NAME` | Mongo database name. |
| `CORS_ORIGINS` | Comma-separated allow-list. If set to `*`, credentials are auto-disabled. |
| `EMERGENT_LLM_KEY` | Universal key for the Anthropic call. App still works without it (falls back to rules engine). |

`frontend/.env`

| Key | Purpose |
|---|---|
| `REACT_APP_BACKEND_URL` | Base URL for all `/api/...` calls. |
| `WDS_SOCKET_PORT` | Dev-server HMR socket port. |
| `ENABLE_HEALTH_CHECK` | Toggles the dev-server health endpoint plugin. |

## Running

The platform supervisor starts both services automatically:

```bash
sudo supervisorctl status        # both should be RUNNING
sudo supervisorctl restart backend
sudo supervisorctl restart frontend
```

Backend listens on `0.0.0.0:8001`, frontend on `3000`. Both are proxied
through the platform ingress — never call them by IP from the client.

## Tests

```bash
cd /app/backend
python -m pytest -q
```

Covers:

- `services/diagnostics.py` — context summary, highest-emission detection,
  rules-based suggestions, date range helpers.
- `services/gamification.py` — Green Points curve (zero, linear, mid, top
  tier, cap), milestone lookup, streak calculation.
- `models/*` — Pydantic length caps and numeric ranges (defence-in-depth
  against oversized or malformed payloads).

## Security posture

- All string fields capped (`max_length`) and numeric fields range-checked
  via Pydantic — prevents oversized payloads.
- LLM prompt builder strips non-printable characters and truncates every
  string to 200 chars before forwarding to Claude — defence against prompt
  injection through user-controlled fields.
- CORS automatically disables `allow_credentials` when origins is `*` (the
  browser would reject the response anyway; we now fail closed in code).
- `EMERGENT_LLM_KEY` is server-side only; never reaches the browser.

## Accessibility

- All form inputs have associated `<label htmlFor>` pairs.
- Icon-only buttons (Share, Refresh, Close, Remove) have `aria-label`s.
- The share dialog declares `role="dialog"`, `aria-modal="true"`,
  `aria-labelledby`, traps focus on the close button on open, listens for
  `Escape`, and locks body scroll while open.
- Charts and progress rings carry text alternatives (`role="img"` +
  descriptive `aria-label`).
- Muted text was bumped to a WCAG-AA compliant green on the page
  background; visible focus outlines added for buttons and inputs.

## Deployment notes

After cloning the repo and redeploying, ensure:

1. `MONGO_URL` and `DB_NAME` point at your production cluster.
2. `CORS_ORIGINS` is set to your production frontend origin (not `*`).
3. `EMERGENT_LLM_KEY` is set if you want AI-generated insights.
4. `REACT_APP_BACKEND_URL` on the frontend points at the deployed backend.

The emissions dictionary is auto-seeded on startup (idempotent — only
inserts keys that don't yet exist).
