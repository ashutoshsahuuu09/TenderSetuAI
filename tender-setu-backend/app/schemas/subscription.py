import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class SubscriptionOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    plan: str
    status: str
    current_period_end: datetime | None

    model_config = ConfigDict(from_attributes=True)


class CheckoutRequest(BaseModel):
    plan: str


class CheckoutOut(BaseModel):
    checkout_url: str
    status: str
