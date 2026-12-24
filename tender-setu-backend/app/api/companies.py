from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from app.api.deps import get_current_user
from app.db import find_document, get_db, insert_document, replace_document
from app.models import Company, User
from app.schemas.company import CompanyCreate, CompanyOut, CompanyUpdate

router = APIRouter(prefix="/companies", tags=["companies"])


@router.get("/me", response_model=CompanyOut)
@router.get("/me/profile", response_model=CompanyOut)
def get_my_company(user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    company = find_document(db, Company, {"owner_id": str(user.id)})
    if not company:
        raise HTTPException(status_code=404, detail="Company profile not found")
    return company


@router.post("", response_model=CompanyOut, status_code=status.HTTP_201_CREATED)
def create_company(payload: CompanyCreate, user: User = Depends(get_current_user),
                   db: Database = Depends(get_db)):
    if find_document(db, Company, {"owner_id": str(user.id)}):
        raise HTTPException(status_code=409, detail="A company profile already exists")
    company = Company(owner_id=user.id, **payload.model_dump(mode="json"))
    try:
        insert_document(db, company)
    except DuplicateKeyError as exc:
        raise HTTPException(status_code=409, detail="A company profile already exists") from exc
    return company


@router.put("/me", response_model=CompanyOut)
@router.put("/me/profile", response_model=CompanyOut)
def update_my_company(payload: CompanyUpdate, user: User = Depends(get_current_user),
                      db: Database = Depends(get_db)):
    company = find_document(db, Company, {"owner_id": str(user.id)})
    if not company:
        raise HTTPException(status_code=404, detail="Company profile not found")
    company = company.model_copy(update=payload.model_dump(exclude_unset=True, mode="json"))
    return replace_document(db, company)
