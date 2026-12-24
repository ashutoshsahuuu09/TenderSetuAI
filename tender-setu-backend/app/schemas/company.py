import uuid

from pydantic import Field, HttpUrl

from app.schemas.common import EntityOut


from pydantic import BaseModel


class CompanyBase(BaseModel):
    name: str = Field(min_length=1, max_length=200)
    registration_number: str | None = Field(default=None, max_length=100)
    industry: str | None = Field(default=None, max_length=120)
    website: HttpUrl | None = None
    description: str | None = None
    address: str | None = None
    annual_turnover: float | None = Field(default=None, ge=0)
    employee_count: int | None = Field(default=None, ge=0)


class CompanyCreate(CompanyBase):
    pass


class CompanyUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=200)
    registration_number: str | None = None
    industry: str | None = None
    website: HttpUrl | None = None
    description: str | None = None
    address: str | None = None
    annual_turnover: float | None = Field(default=None, ge=0)
    employee_count: int | None = Field(default=None, ge=0)


class CompanyOut(CompanyBase, EntityOut):
    owner_id: uuid.UUID
