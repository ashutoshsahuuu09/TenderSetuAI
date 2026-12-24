import uuid

from pydantic import BaseModel, Field

from app.schemas.common import EntityOut


class WorkspaceCreate(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    tender_id: uuid.UUID | None = None
    status: str = "active"
    notes: str | None = None


class WorkspaceUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    tender_id: uuid.UUID | None = None
    status: str | None = None
    notes: str | None = None
    checklist: str | None = None


class WorkspaceOut(WorkspaceCreate, EntityOut):
    user_id: uuid.UUID
    checklist: str | None
