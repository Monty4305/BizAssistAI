from functools import lru_cache
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    APP_NAME: str = "BizAssist AI"
    APP_ENV: str = "development"
    DATABASE_URL: str = "sqlite:///./bizassist.db"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash-lite"
    GEMINI_TIMEOUT_SECONDS: int = 25

    JWT_SECRET: str = "dev-only-insecure-secret-change-in-production"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 480

    ADMIN_EMAIL: str = ""
    ADMIN_PASSWORD: str = ""

    FRONTEND_URL: str = "http://localhost:5173"

    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USERNAME: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM_EMAIL: str = ""
    ADMIN_NOTIFICATION_EMAIL: str = ""

    RATE_LIMIT_CHAT_PER_MINUTE: int = 20
    RATE_LIMIT_LEAD_PER_MINUTE: int = 10
    RATE_LIMIT_LOGIN_PER_MINUTE: int = 10

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def sqlalchemy_database_url(self) -> str:
        url = (self.DATABASE_URL or "").strip()
        if not url:
            return "sqlite:///./bizassist.db"
        if url.startswith("postgres://"):
            return url.replace("postgres://", "postgresql+psycopg://", 1)
        if url.startswith("postgresql://") and not url.startswith("postgresql+"):
            return url.replace("postgresql://", "postgresql+psycopg://", 1)
        return url

    @property
    def cors_origins(self) -> List[str]:
        raw = self.FRONTEND_URL or "http://localhost:5173"
        origins = [origin.strip().rstrip("/") for origin in raw.split(",") if origin.strip()]
        return origins or ["http://localhost:5173"]


@lru_cache()
def get_settings() -> Settings:
    return Settings()
