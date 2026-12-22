"""SQLAlchemy 2.x engine, session management, and database health utilities."""

from __future__ import annotations

import logging
from collections.abc import Generator
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import Settings, get_settings
from app.logging_config import log_event

logger = logging.getLogger("mathhelp.db")


def utcnow() -> datetime:
    return datetime.now(UTC)


class Base(DeclarativeBase):
    pass


def build_engine(settings: Settings | None = None) -> Engine:
    cfg = settings or get_settings()
    url = cfg.database_url
    connect_args: dict[str, Any] = {}
    engine_kwargs: dict[str, Any] = {
        "echo": cfg.db_echo,
        "future": True,
        "pool_pre_ping": True,
    }

    if url.startswith("sqlite"):
        connect_args["check_same_thread"] = False
        engine_kwargs["connect_args"] = connect_args
    else:
        engine_kwargs["pool_size"] = cfg.db_pool_size
        engine_kwargs["max_overflow"] = cfg.db_max_overflow

    eng = create_engine(url, **engine_kwargs)

    # Enforce foreign keys when running local sqlite fallback tests
    if url.startswith("sqlite"):
        @event.listens_for(eng, "connect")
        def _set_sqlite_pragma(dbapi_conn: Any, _record: Any) -> None:
            cursor = dbapi_conn.cursor()
            cursor.execute("PRAGMA foreign_keys=ON")
            cursor.close()

    return eng


_engine: Engine | None = None
_session_factory: sessionmaker[Session] | None = None


def init_db_runtime(settings: Settings | None = None) -> tuple[Engine, sessionmaker[Session]]:
    global _engine, _session_factory
    _engine = build_engine(settings)
    _session_factory = sessionmaker(
        bind=_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )
    return _engine, _session_factory


def get_engine() -> Engine:
    global _engine
    if _engine is None:
        init_db_runtime()
    assert _engine is not None
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    global _session_factory
    if _session_factory is None:
        init_db_runtime()
    assert _session_factory is not None
    return _session_factory


def get_db() -> Generator[Session]:
    factory = get_session_factory()
    db = factory()
    try:
        yield db
    finally:
        db.close()


def check_db_ready(engine: Engine | None = None) -> tuple[bool, str]:
    eng = engine or get_engine()
    try:
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, "ok"
    except Exception as exc:  # noqa: BLE001
        log_event(
            logger,
            logging.ERROR,
            "db_readiness_failed",
            exc_type=type(exc).__name__,
        )
        return False, type(exc).__name__
