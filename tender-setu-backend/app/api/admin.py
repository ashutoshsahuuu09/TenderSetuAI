import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pymongo.database import Database

from app.api.deps import require_admin
from app.db import find_documents, get_db, get_document, insert_document, replace_document
from app.models import Subscription, Tender, User
from app.schemas.auth import UserOut
from app.schemas.tender import TenderCreate, TenderOut

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/dashboard")
def dashboard(user: User = Depends(require_admin), db: Database = Depends(get_db)):
    return {
        "users": db.users.count_documents({}),
        "tenders": db.tenders.count_documents({}),
        "subscriptions": db.subscriptions.count_documents({}),
    }


@router.get("/users", response_model=list[UserOut])
def list_users(user: User = Depends(require_admin), db: Database = Depends(get_db)):
    return find_documents(db, User, sort=[("created_at", -1)])


@router.get("/ingestion-jobs")
def list_ingestion_jobs(user: User = Depends(require_admin)):
    return {"items": [], "message": "No ingestion job queue is configured."}


@router.get("/data-sources")
def list_data_sources(user: User = Depends(require_admin)):
    return {"items": []}


@router.post("/tenders", response_model=TenderOut, status_code=status.HTTP_201_CREATED)
def create_tender(payload: TenderCreate, user: User = Depends(require_admin),
                  db: Database = Depends(get_db)):
    return insert_document(db, Tender(**payload.model_dump(mode="python")))


@router.put("/tenders/{tender_id}", response_model=TenderOut)
def update_tender(tender_id: uuid.UUID, payload: TenderCreate,
                  user: User = Depends(require_admin), db: Database = Depends(get_db)):
    tender = get_document(db, Tender, tender_id)
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    tender = tender.model_copy(update=payload.model_dump(mode="python"))
    return replace_document(db, tender)


@router.delete("/tenders/{tender_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_tender(tender_id: uuid.UUID, user: User = Depends(require_admin),
                  db: Database = Depends(get_db)):
    if not get_document(db, Tender, tender_id):
        raise HTTPException(status_code=404, detail="Tender not found")
    db.tenders.delete_one({"_id": str(tender_id)})
    db.saved_tenders.delete_many({"tender_id": str(tender_id)})
    return Response(status_code=status.HTTP_204_NO_CONTENT)
