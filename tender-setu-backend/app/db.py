from collections.abc import Generator
from datetime import datetime, timezone
from typing import TypeVar
from uuid import UUID

from pymongo import MongoClient
from pymongo.database import Database

from app.core.config import settings
from app.models.entities import MongoDocument

client = MongoClient(settings.mongodb_url, serverSelectionTimeoutMS=5000)
database = client[settings.mongodb_db_name]
DocumentType = TypeVar("DocumentType", bound=MongoDocument)


def get_db() -> Generator[Database, None, None]:
    yield database


def init_db(db: Database = database) -> None:
    db.command("ping")
    db.users.create_index("email", unique=True)
    db.companies.create_index("owner_id", unique=True)
    db.tenders.create_index(
        "reference_number", unique=True,
        partialFilterExpression={"reference_number": {"$type": "string"}},
    )
    db.tenders.create_index([("title", "text"), ("description", "text"), ("organization", "text")])
    db.tenders.create_index([("category", 1), ("location", 1), ("status", 1), ("created_at", -1)])
    db.analyses.create_index([("user_id", 1), ("created_at", -1)])
    db.workspaces.create_index([("user_id", 1), ("updated_at", -1)])
    db.workspace_documents.create_index("stored_filename", unique=True)
    db.workspace_documents.create_index("workspace_id")
    db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    db.subscriptions.create_index("user_id", unique=True)
    db.saved_tenders.create_index([("user_id", 1), ("tender_id", 1)], unique=True)


def close_db() -> None:
    client.close()


def ping_db(db: Database = database) -> bool:
    db.command("ping")
    return True


def get_document(db: Database, model: type[DocumentType], document_id: UUID) -> DocumentType | None:
    return model.from_mongo(db[model.collection].find_one({"_id": str(document_id)}))


def find_document(db: Database, model: type[DocumentType], query: dict) -> DocumentType | None:
    return model.from_mongo(db[model.collection].find_one(query))


def find_documents(db: Database, model: type[DocumentType], query: dict | None = None,
                   sort: list[tuple[str, int]] | None = None) -> list[DocumentType]:
    cursor = db[model.collection].find(query or {})
    if sort:
        cursor = cursor.sort(sort)
    return [model.from_mongo(item) for item in cursor]


def insert_document(db: Database, document: DocumentType) -> DocumentType:
    db[document.collection].insert_one(document.to_mongo())
    return document


def replace_document(db: Database, document: DocumentType) -> DocumentType:
    document = document.model_copy(update={"updated_at": datetime.now(timezone.utc)})
    db[document.collection].replace_one({"_id": str(document.id)}, document.to_mongo(), upsert=True)
    return document
