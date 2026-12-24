import mongomock
import pytest
from fastapi.testclient import TestClient

from app.db import get_db
from app.main import app


@pytest.fixture
def mongo_db():
    mongo_client = mongomock.MongoClient()
    test_db = mongo_client["tender_setu_test"]
    test_db.users.create_index("email", unique=True)
    test_db.companies.create_index("owner_id", unique=True)
    test_db.subscriptions.create_index("user_id", unique=True)
    test_db.saved_tenders.create_index([("user_id", 1), ("tender_id", 1)], unique=True)
    yield test_db
    mongo_client.close()


@pytest.fixture
def client(monkeypatch, mongo_db):
    def override_db():
        yield mongo_db

    monkeypatch.setattr("app.main.init_db", lambda: None)
    monkeypatch.setattr("app.main.close_db", lambda: None)
    app.dependency_overrides[get_db] = override_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
