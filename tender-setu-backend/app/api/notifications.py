import uuid

from fastapi import APIRouter, Depends, HTTPException
from pymongo.database import Database

from app.api.deps import get_current_user
from app.db import find_documents, get_db, get_document, replace_document
from app.models import Notification, User
from app.schemas.notification import NotificationOut

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=list[NotificationOut])
def list_notifications(user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    return find_documents(db, Notification, {"user_id": str(user.id)}, [("created_at", -1)])


@router.put("/{notification_id}/read", response_model=NotificationOut)
def mark_read(notification_id: uuid.UUID, user: User = Depends(get_current_user),
              db: Database = Depends(get_db)):
    notification = get_document(db, Notification, notification_id)
    if not notification or notification.user_id != user.id:
        raise HTTPException(status_code=404, detail="Notification not found")
    notification = notification.model_copy(update={"is_read": True})
    return replace_document(db, notification)
