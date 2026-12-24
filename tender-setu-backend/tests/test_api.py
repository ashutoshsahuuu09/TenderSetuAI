def register_and_login(client):
    response = client.post("/api/v1/auth/register", json={
        "email": "buyer@example.com", "full_name": "Tender Buyer", "password": "secure-pass-123"
    })
    assert response.status_code == 201
    login = client.post("/api/v1/auth/login", json={
        "email": "buyer@example.com", "password": "secure-pass-123"
    })
    assert login.status_code == 200
    return {"Authorization": f"Bearer {login.json()['access_token']}"}


def test_registration_login_and_authenticated_company(client, mongo_db):
    headers = register_and_login(client)
    user_document = mongo_db.users.find_one({"email": "buyer@example.com"})
    assert user_document is not None
    assert isinstance(user_document["_id"], str)
    response = client.post("/api/v1/companies", headers=headers, json={
        "name": "Example Pvt Ltd", "industry": "Construction", "annual_turnover": 5000000
    })
    assert response.status_code == 201
    assert response.json()["name"] == "Example Pvt Ltd"
    assert mongo_db.companies.count_documents({"owner_id": user_document["_id"]}) == 1
    assert client.get("/api/v1/companies/me", headers=headers).status_code == 200


def test_protected_routes_and_tender_pagination(client):
    assert client.get("/api/v1/workspaces").status_code == 401
    headers = register_and_login(client)
    assert client.get("/api/v1/admin/dashboard", headers=headers).status_code == 403
    refreshed = client.post("/api/v1/auth/refresh", json={
        "refresh_token": client.post("/api/v1/auth/login", json={
            "email": "buyer@example.com", "password": "secure-pass-123"
        }).json()["refresh_token"]
    })
    assert refreshed.status_code == 200
    assert client.get("/api/v1/tenders?page=1&page_size=10", headers=headers).json() == {
        "items": [], "total": 0, "page": 1, "page_size": 10
    }
    assert client.get("/health").json() == {"status": "ok"}


def test_workspace_analysis_and_subscription_documents(client):
    headers = register_and_login(client)

    workspace = client.post("/api/v1/workspaces", headers=headers, json={"name": "Bid 2026"})
    assert workspace.status_code == 201
    workspace_id = workspace.json()["id"]
    assert client.get(f"/api/v1/workspaces/{workspace_id}", headers=headers).status_code == 200

    analysis = client.post("/api/v1/ai/analyse-tender", headers=headers, json={
        "document_name": "requirements.txt",
        "document_text": "The bidder must provide a valid business registration and tax certificate.",
    })
    assert analysis.status_code == 201
    assert client.get(f"/api/v1/ai/analyses/{analysis.json()['id']}", headers=headers).status_code == 200

    subscription = client.get("/api/v1/subscriptions", headers=headers)
    assert subscription.status_code == 200
    assert subscription.json()["plan"] == "free"
