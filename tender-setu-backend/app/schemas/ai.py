import uuid

from pydantic import BaseModel, Field


class AnalyseTenderRequest(BaseModel):
    tender_id: uuid.UUID | None = None
    document_name: str | None = None
    document_text: str = Field(min_length=1, max_length=100000)


class AnalysisOut(BaseModel):
    id: uuid.UUID
    tender_id: uuid.UUID | None
    document_name: str | None
    summary: str
    eligibility_score: float | None
    result: str | None


class EligibilityRequest(BaseModel):
    tender_id: uuid.UUID


class EligibilityOut(BaseModel):
    eligible: bool
    score: float
    reasons: list[str]


class ChecklistRequest(BaseModel):
    tender_id: uuid.UUID | None = None
    requirements: list[str] = Field(default_factory=list)
