"""Shared Pydantic model utilities.

Carbon platform documents extend `BaseDocument` so that every record has a
stable string `id` field and a created timestamp, while remaining JSON
serialisable (no raw ObjectId leakage).
"""
from __future__ import annotations

import uuid
from datetime import datetime, timezone

from pydantic import BaseModel, ConfigDict, Field


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class BaseDocument(BaseModel):
    """Common fields for every persisted document in this platform."""

    model_config = ConfigDict(extra="ignore", populate_by_name=True)

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    created_at: str = Field(default_factory=_now_iso)

    def to_mongo(self) -> dict:
        """Serialise to a Mongo-storable dict (datetime → ISO string)."""
        return self.model_dump(mode="json")

    @classmethod
    def from_mongo(cls, doc: dict | None):
        if doc is None:
            return None
        doc.pop("_id", None)
        return cls(**doc)
