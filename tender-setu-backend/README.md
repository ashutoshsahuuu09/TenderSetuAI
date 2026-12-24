# TenderSetu AI - Backend

A FastAPI-based backend for TenderSetu AI, an intelligent tender discovery and analysis platform.

## Features

- JWT authentication with role-based access control
- MongoDB 8 persistence with application-managed collections and indexes
- RESTful APIs following API versioning convention (/api/v1)
- Pydantic validation schemas
- Celery background tasks for document processing
- Redis caching and queue management

## Installation

### MongoDB

From the repository root, copy both environment templates. Set a unique, long
`SECRET_KEY` in the backend `.env`; use the same MongoDB credentials as the root
Compose `.env`. URL-encode special characters in the MongoDB URL password.

```powershell
Copy-Item .env.example .env
Copy-Item tender-setu-backend\.env.example tender-setu-backend\.env
```

Start MongoDB 8 (Docker Desktop works on Windows):

```powershell
docker compose up -d --wait mongodb
docker compose ps
```

In a second PowerShell window:

```powershell
cd tender-setu-backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

The same commands work in Windows PowerShell. `docker compose down` stops MongoDB
without deleting data; `docker compose down -v` also removes the database volume.
The optional Mongo Express UI can be started with `docker compose --profile tools up -d`.
Collections and indexes are initialized when the API starts.

## Environment Variables

See `.env.example` for available environment variables.

Copy `.env.example` to `.env` and set `SECRET_KEY` to a long random value before deployment.
`MONGODB_URL` configures the MongoDB connection and `MONGODB_DB_NAME` selects the database.
Root Compose `.env` credentials configure MongoDB and should match credentials in the
backend connection URI.

Other settings include `ALGORITHM` (HS256), token lifetimes, comma-separated `CORS_ORIGINS`,
Redis/Celery URLs, `UPLOAD_DIRECTORY`, and `PAYMENT_WEBHOOK_SECRET`. Webhook calls are rejected
until a signing secret is configured. Local document uploads are stored under the configured
directory; use private persistent storage for production.

The API uses UUID strings as MongoDB `_id` values, so public UUID response fields and
JWT subject identifiers remain compatible. MongoDB indexes are created on startup.
The configured collections are `users`, `companies`, `tenders`, `analyses`, `workspaces`,
`workspace_documents`, `notifications`, `subscriptions`, and `saved_tenders`.
The included Celery app can be started with
`celery -A app.tasks.celery_app worker --loglevel=info` (add `--pool=solo` on Windows).

The API also exposes `/health`, and API routes use `/api/v1`. Administrators can create and
manage tenders via `/api/v1/admin/tenders`; registration always creates a regular user, so
provision the first administrator through a controlled database operation. Password reset
tokens are returned only in debug mode; configure an email delivery service before exposing
password reset in production.

## API Endpoints

### Authentication
- POST /api/v1/auth/register - Register new user
- POST /api/v1/auth/login - Login and get JWT tokens
- POST /api/v1/auth/logout - Logout (client-side storage removal)
- POST /api/v1/auth/refresh - Refresh access token
- POST /api/v1/auth/forgot-password - Request password reset email
- POST /api/v1/auth/reset-password - Reset password with token

### Companies
- GET /api/v1/companies/me - Get current company profile
- POST /api/v1/companies - Create new company
- PUT /api/v1/companies/me - Update current company
- GET /api/v1/companies/me/profile - Get business profile
- PUT /api/v1/companies/me/profile - Update business profile

### Tenders
- GET /api/v1/tenders - List all tenders (filtered)
- GET /api/v1/tenders/{id} - Get tender details
- GET /api/v1/tenders/search - Search tenders
- POST /api/v1/tenders/{id}/save - Save tender to favorites
- DELETE /api/v1/tenders/{id}/save - Unsave tender

### AI Services
- POST /api/v1/ai/analyse-tender - Analyse tender document
- GET /api/v1/ai/analyses - List AI analyses
- GET /api/v1/ai/analyses/{id} - Get analysis details
- POST /api/v1/ai/eligibility-match - Check eligibility match
- POST /api/v1/ai/generate-checklist - Generate document checklist

### Workspaces
- POST /api/v1/workspaces - Create bid workspace
- GET /api/v1/workspaces - List workspaces
- GET /api/v1/workspaces/{id} - Get workspace details
- PUT /api/v1/workspaces/{id} - Update workspace
- POST /api/v1/workspaces/{id}/documents - Upload documents to workspace
- POST /api/v1/workspaces/{id}/checklist - Generate checklist for workspace

### Notifications
- GET /api/v1/notifications - List notifications
- PUT /api/v1/notifications/{id}/read - Mark notification as read

### Subscriptions
- GET /api/v1/subscriptions - Get subscription status
- POST /api/v1/subscriptions/checkout - Initiate payment checkout
- POST /api/v1/subscriptions/webhook - Webhook handler for payments

### Admin (Protected)
- GET /api/v1/admin/dashboard - Admin dashboard
- GET /api/v1/admin/users - List users
- GET /api/v1/admin/ingestion-jobs - Monitor ingestion jobs
- GET /api/v1/admin/data-sources - Manage data sources

## Project Structure

```
tender-setu-backend/
├── app/
│   ├── __init__.py
│   ├── core/                   # Core application configuration
│   │   ├── __init__.py
│   │   ├── config.py          # Configuration settings
│   │   ├── security.py         # Security utilities (JWT, password)
│   │   └── logging.py         # Logging configuration
│   ├── db.py                   # MongoDB connection, indexes, and data helpers
│   ├── models/                 # Mongo-compatible document models
│   │   ├── __init__.py
│   │   ├── base.py            # Base model
│   │   └── *.py               # Model definitions
│   ├── schemas/                # Pydantic schemas
│   │   ├── __init__.py
│   │   ├── auth.py            # Authentication schemas
│   │   ├── companies.py       # Company schemas
│   │   ├── tenders.py         # Tender schemas
│   │   ├── ai.py              # AI service schemas
│   │   └── subscriptions.py   # Subscription schemas
│   ├── api/                    # FastAPI routes
│   │   ├── __init__.py
│   │   ├── auth.py            # Authentication routes
│   │   ├── companies.py       # Company routes
│   │   ├── tenders.py         # Tender routes
│   │   ├── ai.py              # AI service routes
│   │   ├── workspaces.py      # Workspace routes
│   │   ├── notifications.py   # Notification routes
│   │   └── admin.py           # Admin routes
│   ├── services/               # Business logic layers
│   │   ├── __init__.py
│   │   ├── ai_analysis.py     # AI analysis service
│   │   ├── eligibility.py     # Eligibility matching service
│   │   ├── notifications.py   # Notification service
│   │   └── payments.py       # Payment processing service
│   └── tasks/                  # Celery background tasks
│       └── __init__.py
├── tests/                      # Test suite
│   ├── conftest.py            # pytest fixtures
│   ├── test_auth.py           # Authentication tests
│   ├── test_companies.py      # Company endpoint tests
│   └── test_tenders.py        # Tender endpoint tests
├── .env.example               # Environment variables template
├── .env                       # Actual environment (not in git)
├── requirements.txt           # Python dependencies
├── pyproject.toml            # Project configuration
└── docker-compose.yml        # Located at repository root; MongoDB service
```

## Running Tests

```bash
# Install test dependencies
pip install pytest pytest-cov httpx

# Run all tests
python -m pytest -v
```

## License

Copyright © 2026 TenderSetu AI. All rights reserved.