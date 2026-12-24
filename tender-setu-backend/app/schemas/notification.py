import uuid

from pydantic import BaseModel

from app.schemas.common import EntityOut


class NotificationOut(EntityOut):
    user_id: uuid.UUID
    title: str
    message: str
    is_read: bool
