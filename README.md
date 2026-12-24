# TenderSetu AI

TenderSetu AI is a tender discovery and bid-workspace platform. It provides a
React user interface, a versioned FastAPI backend, and MongoDB persistence.

## System architecture

```mermaid
flowchart LR
    Browser[Browser / React SPA] -->|HTTPS + Bearer JWT| API[FastAPI /api/v1]
    API --> Auth[JWT authentication]
    API --> Services[Domain services]
    Services --> Mongo[(MongoDB 8)]
    Services --> Redis[(Redis)]
    Redis --> Celery[Celery workers]
    API --> Files[(Uploaded documents)]
    MongoExpress[Mongo Express] --> Mongo
```

## Application flow

```mermaid
sequenceDiagram
    participant U as User
    participant F as React frontend
    participant A as FastAPI
    participant M as MongoDB

    U->>F: Register or sign in
    F->>A: POST /api/v1/auth/register or /login
    A->>M: Read or create user
    M-->>A: User document
    A-->>F: Access and refresh JWT
    F->>A: Authenticated API request
    A->>M: Query/update domain collection
    M-->>A: Document result
    A-->>F: Pydantic response
```

## Main features

- User registration, login, refresh tokens, and password reset
- JWT role protection and company profiles
- Tender search, filtering, details, and saved tenders
- AI-style tender analysis, eligibility checks, and checklist generation
- Bid workspaces, document uploads, notes, and checklists
- Notifications and subscription status
- Admin dashboard and management routes
- Persistent light/dark themes in the frontend

## MongoDB collections

| Collection | Purpose |
|---|---|
| `users` | Accounts, roles, password hashes |
| `companies` | Company profiles linked to owners |
| `tenders` | Tender listings and discovery records |
| `saved_tenders` | User/tender save relationships |
| `analyses` | Tender and document analysis results |
| `workspaces` | Bid workspaces and checklists |
| `workspace_documents` | Workspace document metadata |
| `notifications` | Read/unread user notifications |
| `subscriptions` | User plan and provider state |

Each public model uses a UUID string as `_id`. MongoDB indexes are created at
API startup. The configured indexes include unique emails and owner IDs, tender
text/search fields, and user-focused notification/workspace indexes.

## Repository layout

```text
TenderSetuAI/
├── tender-setu-backend/   FastAPI, JWT, MongoDB, Celery
├── tender-setu-frontend/  React, Vite, Zustand, responsive UI
├── docker-compose.yml     MongoDB 8 and optional Mongo Express
├── .env.example           Docker credential template
└── README.md
```

## Quick start

### 1. Configure MongoDB

From the repository root:

```powershell
Copy-Item .env.example .env
Copy-Item tender-setu-backend\.env.example tender-setu-backend\.env
Copy-Item tender-setu-frontend\.env.example tender-setu-frontend\.env
```

Set unique values in both `.env` files. Use URL-encoded credentials in the
MongoDB URI and keep the backend database credentials consistent with Docker.

### 2. Start MongoDB

```powershell
docker compose up -d --wait mongodb
docker compose ps
```

Optional administration UI:

```powershell
docker compose --profile tools up -d mongo-express
```

Mongo Express is available at `http://localhost:8081`.

### 3. Run the backend

```powershell
cd tender-setu-backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- API: http://localhost:8000
- Health: http://localhost:8000/health
- Swagger: http://localhost:8000/docs

### 4. Run the frontend

Open a second terminal:

```powershell
cd tender-setu-frontend
npm install
npm run dev
```

The frontend is available at http://localhost:5173.

## Environment reference

The backend uses the following main settings:

| Variable | Purpose |
|---|---|
| `SECRET_KEY` | JWT signing key; replace before deployment |
| `MONGODB_URL` | MongoDB connection URI |
| `MONGODB_DB_NAME` | MongoDB database name |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `REDIS_URL` | Redis cache URL |
| `CELERY_BROKER_URL` | Celery task broker |
| `UPLOAD_DIRECTORY` | Local uploaded-document directory |
| `PAYMENT_WEBHOOK_SECRET` | Payment webhook signing secret |

## Validation

```powershell
cd tender-setu-backend
python -m pytest -q

cd ..\tender-setu-frontend
npm run build
```

## Production notes

- Replace default secrets and restrict MongoDB network exposure.
- Put the backend and frontend behind HTTPS.
- Configure SMTP for password reset emails.
- Move uploaded files and AI processing to durable object storage when deployed.
- Use Redis/Celery workers for document ingestion and background jobs.
- Provision the first administrator through a controlled application/database process.

## License

Copyright © 2026 TenderSetu AI. All rights reserved.
