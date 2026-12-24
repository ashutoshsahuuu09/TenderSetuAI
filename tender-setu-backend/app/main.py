from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import admin, ai, auth, companies, notifications, subscriptions, tenders, workspaces
from app.core.config import settings
from app.core.logging import configure_logging
from app.db import close_db, init_db

configure_logging(settings.debug)


@asynccontextmanager
async def lifespan(_: FastAPI):
    init_db()
    try:
        yield
    finally:
        close_db()


app = FastAPI(title=settings.app_name, version="1.0.0", debug=settings.debug, lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health", tags=["health"])
def health():
    return {"status": "ok"}


for route in (auth.router, companies.router, tenders.router, ai.router, workspaces.router,
              notifications.router, subscriptions.router, admin.router):
    app.include_router(route, prefix=settings.api_v1_prefix)
