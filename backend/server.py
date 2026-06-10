"""FastAPI entrypoint — wires routers, CORS, and seeds the Emissions Dictionary."""
from __future__ import annotations

import logging
import os
import sys
from pathlib import Path

from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI
from starlette.middleware.cors import CORSMiddleware

ROOT_DIR = Path(__file__).parent
sys.path.insert(0, str(ROOT_DIR))
load_dotenv(ROOT_DIR / ".env")

from data.emissions_seed import SEED_EMISSIONS  # noqa: E402
from db import close_client, get_db  # noqa: E402
from routes import actions as actions_routes  # noqa: E402
from routes import emissions as emissions_routes  # noqa: E402
from routes import gamification as gamification_routes  # noqa: E402
from routes import insights as insights_routes  # noqa: E402
from routes import users as users_routes  # noqa: E402

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger(__name__)


app = FastAPI(title="Carbon Footprint Awareness Platform")

api_router = APIRouter(prefix="/api")


@api_router.get("/")
async def root() -> dict:
    return {
        "service": "carbon-footprint-platform",
        "status": "ok",
        "version": "0.1.0",
    }


@api_router.get("/health")
async def health() -> dict:
    db = get_db()
    count = await db.emissions_entries.count_documents({})
    return {"ok": True, "emissions_entries": count}


api_router.include_router(users_routes.router)
api_router.include_router(actions_routes.router)
api_router.include_router(emissions_routes.router)
api_router.include_router(insights_routes.router)
api_router.include_router(gamification_routes.router)

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials="*" not in os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_origins=os.environ.get("CORS_ORIGINS", "*").split(","),
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    max_age=600,
)


@app.on_event("startup")
async def seed_emissions_dictionary() -> None:
    db = get_db()
    existing_keys = {
        d["key"]
        async for d in db.emissions_entries.find({}, {"key": 1, "_id": 0})
    }
    to_insert = []
    from models import EmissionsEntry

    for seed in SEED_EMISSIONS:
        if seed["key"] in existing_keys:
            continue
        to_insert.append(EmissionsEntry(**seed).to_mongo())
    if to_insert:
        await db.emissions_entries.insert_many(to_insert)
        logger.info("Seeded %d emissions entries", len(to_insert))


@app.on_event("shutdown")
async def _shutdown() -> None:
    await close_client()
