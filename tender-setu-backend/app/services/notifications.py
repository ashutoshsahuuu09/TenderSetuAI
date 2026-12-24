from uuid import UUID

from pymongo.database import Database

from app.db import insert_document
from app.models import Notification


def create_notification(db: Database, user_id: UUID, title: str, message: str) -> Notification:
    return insert_document(db, Notification(user_id=user_id, title=title, message=message))
