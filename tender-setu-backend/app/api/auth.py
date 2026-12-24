import uuid
from datetime import timedelta

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.errors import DuplicateKeyError
from pymongo.database import Database

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.security import create_access_token, decode_token, hash_password, verify_password
from app.db import find_document, get_db, get_document, insert_document, replace_document
from app.models import User
from app.schemas.auth import (ForgotPasswordRequest, LoginRequest, RefreshRequest, RegisterRequest,
                              ResetPasswordRequest, TokenPair, UserOut)
from app.services.email import send_password_reset_email

router = APIRouter(prefix="/auth", tags=["auth"])


def tokens_for(user: User) -> TokenPair:
    return TokenPair(
        access_token=create_access_token(user.id),
        refresh_token=create_access_token(
            user.id, timedelta(days=settings.refresh_token_expire_days), token_type="refresh"
        ),
    )


@router.post("/register", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Database = Depends(get_db)):
    if find_document(db, User, {"email": payload.email.lower()}):
        raise HTTPException(status_code=409, detail="Email is already registered")
    user = User(email=payload.email.lower(), full_name=payload.full_name.strip(),
                hashed_password=hash_password(payload.password))
    try:
        insert_document(db, user)
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="Email is already registered") from exc
    return user


@router.post("/login", response_model=TokenPair)
def login(payload: LoginRequest, db: Database = Depends(get_db)):
    user = find_document(db, User, {"email": payload.email.lower()})
    if not user or not user.is_active or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Incorrect email or password",
                            headers={"WWW-Authenticate": "Bearer"})
    return tokens_for(user)


@router.post("/logout")
def logout(user: User = Depends(get_current_user)):
    return {"message": "Logged out. Remove the access and refresh tokens from client storage.", "user_id": str(user.id)}


@router.post("/refresh", response_model=TokenPair)
def refresh(payload: RefreshRequest, db: Database = Depends(get_db)):
    try:
        user_id = uuid.UUID(decode_token(payload.refresh_token, expected_type="refresh")["sub"])
    except (ValueError, KeyError):
        raise HTTPException(status_code=401, detail="Invalid or expired refresh token")
    user = get_document(db, User, user_id)
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Invalid user")
    return tokens_for(user)


@router.post("/forgot-password")
def forgot_password(payload: ForgotPasswordRequest, db: Database = Depends(get_db)):
    user = find_document(db, User, {"email": payload.email.lower()})
    response = {"message": "If that account exists, password reset instructions have been sent."}
    if user:
        reset_token = create_access_token(user.id, timedelta(minutes=20), token_type="reset")
        if settings.smtp_host:
            send_password_reset_email(user.email, reset_token)
        elif settings.debug:
            response["reset_token"] = reset_token
    return response


@router.post("/reset-password")
def reset_password(payload: ResetPasswordRequest, db: Database = Depends(get_db)):
    try:
        user_id = uuid.UUID(decode_token(payload.token, expected_type="reset")["sub"])
    except (ValueError, KeyError):
        raise HTTPException(status_code=400, detail="Invalid or expired reset token")
    user = get_document(db, User, user_id)
    if not user:
        raise HTTPException(status_code=400, detail="Invalid reset token")
    user = user.model_copy(update={"hashed_password": hash_password(payload.new_password)})
    replace_document(db, user)
    return {"message": "Password reset successfully"}
