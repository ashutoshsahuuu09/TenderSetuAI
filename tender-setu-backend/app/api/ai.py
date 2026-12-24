import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pymongo.database import Database

from app.api.deps import get_current_user
from app.db import find_document, find_documents, get_db, get_document, insert_document
from app.models import Analysis, Company, Tender, User
from app.schemas.ai import (AnalyseTenderRequest, AnalysisOut, ChecklistRequest, EligibilityOut,
                            EligibilityRequest)
from app.services.ai_analysis import make_checklist, summarize_document
from app.services.eligibility import assess_eligibility

router = APIRouter(prefix="/ai", tags=["ai"])


@router.post("/analyse-tender", response_model=AnalysisOut, status_code=status.HTTP_201_CREATED)
def analyse_tender(payload: AnalyseTenderRequest, user: User = Depends(get_current_user),
                   db: Database = Depends(get_db)):
    if payload.tender_id and not get_document(db, Tender, payload.tender_id):
        raise HTTPException(status_code=404, detail="Tender not found")
    summary, result = summarize_document(payload.document_text, payload.document_name)
    analysis = Analysis(user_id=user.id, tender_id=payload.tender_id, document_name=payload.document_name,
                        summary=summary, result=result)
    insert_document(db, analysis)
    return analysis


@router.get("/analyses", response_model=list[AnalysisOut])
def list_analyses(user: User = Depends(get_current_user), db: Database = Depends(get_db)):
    return find_documents(db, Analysis, {"user_id": str(user.id)}, [("created_at", -1)])


@router.get("/analyses/{analysis_id}", response_model=AnalysisOut)
def get_analysis(analysis_id: uuid.UUID, user: User = Depends(get_current_user),
                 db: Database = Depends(get_db)):
    analysis = get_document(db, Analysis, analysis_id)
    if not analysis or analysis.user_id != user.id:
        raise HTTPException(status_code=404, detail="Analysis not found")
    return analysis


@router.post("/eligibility-match", response_model=EligibilityOut)
def eligibility_match(payload: EligibilityRequest, user: User = Depends(get_current_user),
                      db: Database = Depends(get_db)):
    tender = get_document(db, Tender, payload.tender_id)
    if not tender:
        raise HTTPException(status_code=404, detail="Tender not found")
    company = find_document(db, Company, {"owner_id": str(user.id)})
    eligible, score, reasons = assess_eligibility(company, tender)
    return EligibilityOut(eligible=eligible, score=score, reasons=reasons)


@router.post("/generate-checklist")
def generate_checklist(payload: ChecklistRequest, user: User = Depends(get_current_user)):
    return {"items": make_checklist(payload.requirements)}
