import re
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pymongo.database import Database

from app.api.deps import get_current_user
from app.db import find_documents, get_db, get_document
from app.models import Tender, User
from app.schemas.tender import SavedTenderOut, TenderList, TenderOut

router = APIRouter(prefix="/tenders", tags=["tenders"])


@router.get("", response_model=TenderList)
def list_tenders(page: int = Query(1, ge=1), page_size: int = Query(20, ge=1, le=100),
                 category: str | None = None, location: str | None = None,
                 status_filter: str | None = Query(None, alias="status"),
                 q: str | None = None, db: Database = Depends(get_db)):
    query = {}
    if category:
        query["category"] = {"$regex": re.escape(category), "$options": "i"}
    if location:
        query["location"] = {"$regex": re.escape(location), "$options": "i"}
    if status_filter:
        query["status"] = status_filter
    if q:
        pattern = {"$regex": re.escape(q), "$options": "i"}
        query["$or"] = [{"title": pattern}, {"description": pattern}, {"organization": pattern}]
    collection = db[Tender.collection]
    total = collection.count_documents(query)
    records = collection.find(query).sort("created_at", -1).skip((page - 1) * page_size).limit(page_size)
    items = [Tender.from_mongo(record) for record in records]
    return TenderList(items=items, total=total, page=page, page_size=page_size)


@router.get("/search", response_model=TenderList)
def search_tenders(q: str = Query(..., min_length=1), page: int = Query(1, ge=1),
                   page_size: int = Query(20, ge=1, le=100), db: Database = Depends(get_db)):
    return list_tenders(page=page, page_size=page_size, q=q, db=db)


@router.get("/{tender_id}", response_model=TenderOut)
def get_tender(tender_id: uuid.UUID, db: Database = Depends(get_db)):
    tender = get_document(db, Tender, tender_id)
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    return tender


@router.post("/{tender_id}/save", response_model=SavedTenderOut)
def save_tender(tender_id: uuid.UUID, user: User = Depends(get_current_user),
                db: Database = Depends(get_db)):
    if not get_document(db, Tender, tender_id):
        raise HTTPException(status_code=404, detail="Tender not found")
    db.saved_tenders.update_one(
        {"user_id": str(user.id), "tender_id": str(tender_id)},
        {"$setOnInsert": {"_id": f"{user.id}:{tender_id}", "user_id": str(user.id),
                          "tender_id": str(tender_id)}},
        upsert=True,
    )
    return SavedTenderOut(tender_id=tender_id, saved=True)


@router.delete("/{tender_id}/save", response_model=SavedTenderOut)
def unsave_tender(tender_id: uuid.UUID, user: User = Depends(get_current_user),
                  db: Database = Depends(get_db)):
    db.saved_tenders.delete_one({"user_id": str(user.id), "tender_id": str(tender_id)})
    return SavedTenderOut(tender_id=tender_id, saved=False)
