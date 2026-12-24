from datetime import datetime, timezone
from typing import Any, ClassVar
from uuid import UUID, uuid4

from pydantic import BaseModel, ConfigDict, Field


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class MongoDocument(BaseModel):
    model_config = ConfigDict(from_attributes=True, extra="ignore")

    collection: ClassVar[str]
    id: UUID = Field(default_factory=uuid4)
    created_at: datetime = Field(default_factory=utc_now)
    updated_at: datetime = Field(default_factory=utc_now)

    def to_mongo(self) -> dict[str, Any]:
        data = self.model_dump()
        data["_id"] = str(data.pop("id"))
        for key, value in data.items():
            if isinstance(value, UUID):
                data[key] = str(value)
        return data

    @classmethod
    def from_mongo(cls, data: dict[str, Any] | None):
        if data is None:
            return None
        document = dict(data)
        document["id"] = document.pop("_id")
        return cls.model_validate(document)


class User(MongoDocument):
    collection = "users"
    email: str
    full_name: str
    hashed_password: str
    role: str = "user"
    is_active: bool = True


class Company(MongoDocument):
    collection = "companies"
    owner_id: UUID
    name: str
    registration_number: str | None = None
    industry: str | None = None
    website: str | None = None
    description: str | None = None
    address: str | None = None
    annual_turnover: float | None = None
    employee_count: int | None = None


class Tender(MongoDocument):
    collection = "tenders"
    title: str
    reference_number: str | None = None
    description: str | None = None
    organization: str | None = None
    category: str | None = None
    location: str | None = None
    estimated_value: float | None = None
    currency: str = "INR"
    deadline: datetime | None = None
    status: str = "open"
    source_url: str | None = None


class Analysis(MongoDocument):
    collection = "analyses"
    user_id: UUID
    tender_id: UUID | None = None
    document_name: str | None = None
    summary: str
    eligibility_score: float | None = None
    result: str | None = None


class Workspace(MongoDocument):
    collection = "workspaces"
    user_id: UUID
    tender_id: UUID | None = None
    name: str
    status: str = "active"
    notes: str | None = None
    checklist: str | None = None


class WorkspaceDocument(MongoDocument):
    collection = "workspace_documents"
    workspace_id: UUID
    original_filename: str
    stored_filename: str
    media_type: str | None = None
    size_bytes: int


class Notification(MongoDocument):
    collection = "notifications"
    user_id: UUID
    title: str
    message: str
    is_read: bool = False


class Subscription(MongoDocument):
    collection = "subscriptions"
    user_id: UUID
    plan: str = "free"
    status: str = "active"
    provider_customer_id: str | None = None
    current_period_end: datetime | None = None


class SavedTender(BaseModel):
    user_id: UUID
    tender_id: UUID
    created_at: datetime = Field(default_factory=utc_now)
