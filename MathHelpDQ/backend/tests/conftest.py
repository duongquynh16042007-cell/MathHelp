"""Shared pytest fixtures for Unit, API integration, and DB tests."""

from __future__ import annotations

import os
import tempfile
from collections.abc import Generator
from contextlib import contextmanager
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, make_url
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.schema import CreateSchema, DropSchema

from app.config import Settings, normalize_database_url
from app.database import Base, init_db_runtime
from app.main import create_app
from app.middleware.security import rate_limiter
from app.seed import DEFAULT_SEED_PATH, seed_database
from app.services.email_service import clear_sandbox_outbox


@contextmanager
def isolated_database() -> Generator[str]:
    """Keep each test's tables and Alembic revision together, outside public."""
    pg_url = os.environ.get("TEST_POSTGRES_URL")
    if pg_url:
        url = make_url(normalize_database_url(pg_url))
        if url.get_backend_name() != "postgresql" or os.getenv("APP_ENV") in {"production", "staging"}:
            raise RuntimeError("Use a dedicated PostgreSQL test database in a local/test environment.")
        schema = f"mh_test_{uuid4().hex}"
        admin = create_engine(url)
        with admin.begin() as conn:
            conn.execute(CreateSchema(schema))
        try:
            scoped = url.update_query_dict({"options": f"-csearch_path={schema}"})
            yield scoped.render_as_string(hide_password=False)
        finally:
            with admin.begin() as conn:
                conn.execute(DropSchema(schema, cascade=True))
            admin.dispose()
        return
    with tempfile.TemporaryDirectory() as tmpdir:
        db_file = Path(tmpdir) / "mathhelp_test.db"
        yield f"sqlite:///{db_file.as_posix()}"


@pytest.fixture
def test_db_url() -> Generator[str]:
    with isolated_database() as url:
        yield url


@pytest.fixture(scope="module")
def browser_db_url() -> Generator[str]:
    with isolated_database() as url:
        yield url


@pytest.fixture
def test_settings(test_db_url: str) -> Settings:
    return Settings(
        app_env="test",
        database_url=test_db_url,
        secret_key="test-only-random-secret-key-at-least-32-bytes",
        email_transport="sandbox_memory",
        public_base_url="http://testserver",
        rate_limit_enabled=False,
    )


@pytest.fixture
def app_and_db(test_settings: Settings) -> Generator[tuple[TestClient, sessionmaker[Session]]]:
    rate_limiter.reset()
    clear_sandbox_outbox()

    app = create_app(settings_override=test_settings)
    engine, session_factory = init_db_runtime(test_settings)
    Base.metadata.create_all(bind=engine)
    with session_factory() as db:
        seed_database(db, DEFAULT_SEED_PATH)

    try:
        with TestClient(app) as client:
            yield client, session_factory
    finally:
        engine.dispose()


@pytest.fixture
def client(app_and_db: tuple[TestClient, sessionmaker[Session]]) -> TestClient:
    return app_and_db[0]


@pytest.fixture
def db_session_factory(app_and_db: tuple[TestClient, sessionmaker[Session]]) -> sessionmaker[Session]:
    return app_and_db[1]


def register_and_get_csrf(
    client: TestClient,
    email: str = "student1@example.edu.vn",
    password: str = "StrongPass123!",
    full_name: str = "Sinh Viên Một",
    extra: dict | None = None,
) -> tuple[dict, str]:
    payload = {
        "full_name": full_name,
        "email": email,
        "password": password,
    }
    if extra:
        payload.update(extra)
    resp = client.post("/api/v1/auth/register", json=payload)
    assert resp.status_code == 201, resp.text
    data = resp.json()
    return data, data["csrf_token"]
