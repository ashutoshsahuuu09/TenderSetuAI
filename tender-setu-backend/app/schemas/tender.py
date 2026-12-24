import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from app.schemas.common import EntityOut


class TenderCreate(BaseModel):
    title: str = Field(min_length=1, max_length=300)
    reference_number: str | None = None
    description: str | None = None
    organization: str | None = None
    category: str | None = None
    location: str | None = None
    estimated_value: float | None = Field(default=None, ge=0)
    currency: str = "INR"
    deadline: datetime | None = None
    status: str = "open"
    source_url: str | None = None


class TenderOut(TenderCreate, EntityOut):
    pass


class TenderList(BaseModel):
    items: list[TenderOut]
    total: int
    page: int
    page_size: int


class SavedTenderOut(BaseModel):
    tender_id: uuid.UUID
    saved: bool
