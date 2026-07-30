"""FastAPI application entrypoint."""
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import settings
from .database import Base, SessionLocal, engine
from .routers import (
    admin,
    auth,
    chat,
    discovery,
    likes,
    matches,
    moderation,
    profile,
    reports,
    support,
)
from .seed import DEMO_LOGINS, seed


@asynccontextmanager
async def lifespan(app: FastAPI):
    if settings.reset_db_on_startup:
        Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    if settings.seed_on_startup:
        with SessionLocal() as db:
            seed(db)
    yield


app = FastAPI(
    title=settings.app_name,
    version="1.0.0",
    description="Dating app backend — Phase A baseline (no chat). RBAC: member/moderator/support/admin.",
    lifespan=lifespan,
)

# Permissive CORS for local web/mobile clients during development.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(profile.router)
app.include_router(discovery.router)
app.include_router(likes.router)
app.include_router(matches.router)
app.include_router(reports.router)
app.include_router(moderation.router)
app.include_router(support.router)
app.include_router(admin.router)
app.include_router(chat.router)


@app.get("/", tags=["meta"])
def root():
    return {
        "app": settings.app_name,
        "status": "ok",
        "docs": "/docs",
        "demo_password": settings.demo_password,
        "demo_logins": {role.value: email for role, email in DEMO_LOGINS.items()},
    }


@app.get("/health", tags=["meta"])
def health():
    return {"status": "healthy"}
