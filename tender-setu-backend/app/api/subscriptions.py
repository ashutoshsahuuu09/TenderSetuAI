import hashlib
import hmac
import json
import uuid

from fastapi import APIRouter, Depends, HTTPException, Request
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.api.deps import get_current_user
from app.core.config import settings
from app.db import find_document, get_db, insert_document, replace_document
from app.models import Subscription, User
from app.schemas.subscription import CheckoutOut, CheckoutRequest, SubscriptionOut
from app.services.payments import create_checkout

router = APIRouter(prefix="/subscriptions", tags=["subscriptions"])


@router.get("", response_model=SubscriptionOut)
def get_subscription(user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    subscription = find_document(db, Subscription, {"user_id": str(user.id)})
    if not subscription:
        try:
            subscription = insert_document(db, Subscription(user_id=user.id))
        except DuplicateKeyError:
            subscription = find_document(db, Subscription, {"user_id": str(user.id)})
    return subscription


@router.post("/checkout", response_model=CheckoutOut)
def checkout(payload: CheckoutRequest, user: User = Depends(get_current_user)):
    if payload.plan not in {"free", "starter", "professional", "enterprise"}:
        raise HTTPException(status_code=422, detail="Unknown subscription plan")
    return create_checkout(payload.plan)


@router.post("/webhook")
async def payment_webhook(request: Request, db: Database = Depends(get_db)):
    if not settings.payment_webhook_secret:
        raise HTTPException(status_code=503, detail="Payment webhook is not configured")
    raw_body = await request.body()
    provided_signature = request.headers.get("X-Webhook-Signature", "")
    expected_signature = hmac.new(
        settings.payment_webhook_secret.encode(), raw_body, hashlib.sha256
    ).hexdigest()
    if not hmac.compare_digest(provided_signature, expected_signature):
        raise HTTPException(status_code=401, detail="Invalid webhook signature")
    try:
        payload = json.loads(raw_body)
    except (ValueError, UnicodeDecodeError):
        raise HTTPException(status_code=400, detail="Invalid webhook payload")
    try:
        user_id = uuid.UUID(payload["user_id"])
        plan = payload["plan"]
        payment_status = payload["status"]
    except (KeyError, TypeError, ValueError):
        raise HTTPException(status_code=422, detail="user_id, plan, and status are required")
    if plan not in {"free", "starter", "professional", "enterprise"}:
        raise HTTPException(status_code=422, detail="Unknown subscription plan")
    subscription = find_document(db, Subscription, {"user_id": str(user_id)})
    if not subscription:
        raise HTTPException(status_code=404, detail="Subscription not found")
    subscription = subscription.model_copy(update={
        "plan": plan, "status": "active" if payment_status == "paid" else "past_due"
    })
    replace_document(db, subscription)
    return {"received": True}
