import os
import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend root is importable
BACKEND_DIR = Path(__file__).resolve().parent.parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

os.environ["APP_ENV"] = "test"
os.environ["JWT_SECRET"] = "test-secret-key-with-at-least-32-characters-12345"
os.environ["ADMIN_EMAIL"] = "admin@bizassist-test.example.com"
os.environ["ADMIN_PASSWORD"] = "TestAdmin#2026"
os.environ["GEMINI_API_KEY"] = "test-gemini-key"
os.environ["GEMINI_MODEL"] = "gemini-2.5-flash"

from app.config import get_settings
from app.database import Base, get_db
from app.main import create_app
from app.security.rate_limit import rate_limiter
from app.services.seed_service import ensure_seed_data


@pytest.fixture()
def test_db_session(tmp_path):
    get_settings.cache_clear()
    db_file = tmp_path / "test_bizassist.db"
    engine = create_engine(
        f"sqlite:///{db_file}",
        connect_args={"check_same_thread": False},
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    ensure_seed_data(db)
    try:
        yield db, TestingSessionLocal
    finally:
        db.close()
        engine.dispose()


@pytest.fixture()
def client(test_db_session):
    _db, TestingSessionLocal = test_db_session
    rate_limiter.reset()
    rate_limiter.enabled = True

    app = create_app()

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_token(client):
    res = client.post(
        "/api/auth/login",
        json={
            "email": os.environ["ADMIN_EMAIL"],
            "password": os.environ["ADMIN_PASSWORD"],
        },
    )
    assert res.status_code == 200
    return res.json()["access_token"]
