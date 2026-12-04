from contextlib import asynccontextmanager
import logging
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.config import get_settings
from app.database import Base, SessionLocal, engine
from app.routers import (
    admin_automation,
    admin_conversations,
    admin_dashboard,
    admin_knowledge,
    admin_leads,
    admin_settings,
    auth,
    chat,
    health,
    leads,
    public,
)
from app.services.seed_service import ensure_seed_data


logger = logging.getLogger("bizassist.startup")


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings = get_settings()
    logger.info(
        "Startup config check: env=%s ai_configured=%s model=%s",
        settings.APP_ENV,
        bool((settings.GEMINI_API_KEY or "").strip()),
        settings.GEMINI_MODEL,
    )
    # Ensure schema exists in local dev / fresh deployments and seed initial demo business config.
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_seed_data(db)
    finally:
        db.close()
    yield


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title="BizAssist AI API",
        description="Intelligent Business Assistant & Lead Automation Platform API",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["Authorization", "Content-Type", "X-Session-Token"],
    )

    app.include_router(health.router)
    app.include_router(public.router)
    app.include_router(chat.router)
    app.include_router(leads.router)
    app.include_router(auth.router)
    app.include_router(admin_dashboard.router)
    app.include_router(admin_leads.router)
    app.include_router(admin_conversations.router)
    app.include_router(admin_automation.router)
    app.include_router(admin_knowledge.router)
    app.include_router(admin_settings.router)

    @app.exception_handler(SQLAlchemyError)
    async def sqlalchemy_exception_handler(_request: Request, _exc: SQLAlchemyError):
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "A database operation failed. Please try again later."},
        )

    return app


app = create_app()
