"""Application configuration loaded strictly from environment variables."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import Literal
from urllib.parse import urlsplit

from pydantic import Field, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = BACKEND_DIR.parent


def normalize_database_url(url: str) -> str:
    """Normalize provider PostgreSQL URLs (Render/Supabase) for SQLAlchemy + psycopg v3."""
    raw = (url or "").strip()
    if raw.startswith("postgres://"):
        return "postgresql+psycopg://" + raw[len("postgres://") :]
    if raw.startswith("postgresql://"):
        return "postgresql+psycopg://" + raw[len("postgresql://") :]
    return raw


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(PROJECT_ROOT / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
        hide_input_in_errors=True,
    )

    app_name: str = "MathHelp Linear Algebra API"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    app_release: str = "1.0.0"
    debug: bool = False

    # Database — PostgreSQL is the primary target; SQLite is strictly disallowed in staging/prod
    database_url: str = "postgresql+psycopg://mathhelp:mathhelp@localhost:5432/mathhelp"
    db_echo: bool = False
    db_pool_size: int = 5
    db_max_overflow: int = 10

    # Security & Sessions
    secret_key: str = "dev-only-change-me-at-least-32-chars-random"
    session_cookie_name: str = "mh_session"
    csrf_cookie_name: str = "mh_csrf"
    session_ttl_hours: int = 168  # 7 days
    session_cookie_secure: bool | None = None
    session_cookie_samesite: Literal["lax", "strict", "none"] = "lax"
    session_cookie_domain: str | None = None

    # Auth tokens
    email_verify_ttl_hours: int = 24
    password_reset_ttl_minutes: int = 30
    require_verified_email_for_sensitive: bool = False
    allow_demo_login: bool = False

    # Base URL for verification / reset links
    public_base_url: str = "http://localhost:8000"
    cors_allow_origins: str = ""

    # Email configuration
    email_transport: Literal["smtp", "sandbox_memory", "disabled"] = "smtp"
    smtp_host: str = "localhost"
    smtp_port: int = 1025
    smtp_username: str = ""
    smtp_password: str = ""
    smtp_use_tls: bool = False
    smtp_use_ssl: bool = False
    smtp_from_email: str = "noreply@mathhelp.local"
    smtp_from_name: str = "MathHelp"
    smtp_timeout_seconds: float = 10.0

    # Request limits & rate limiting
    max_request_body_bytes: int = 1_048_576  # 1 MiB
    rate_limit_enabled: bool = True
    rate_limit_auth_per_minute: int = 20
    rate_limit_feedback_per_minute: int = 10
    rate_limit_math_per_minute: int = 40

    # Math verification compute safety
    math_worker_timeout_seconds: float = 5.0
    math_max_concurrency: int = 4

    # Static frontend directory (only explicit public files/dirs are served)
    frontend_root: Path = Field(default=PROJECT_ROOT)

    @property
    def is_production(self) -> bool:
        return self.app_env == "production"

    @property
    def is_staging(self) -> bool:
        return self.app_env == "staging"

    @property
    def cookie_secure(self) -> bool:
        if self.session_cookie_secure is not None:
            return self.session_cookie_secure
        return self.app_env in ("staging", "production")

    @property
    def cors_origins_list(self) -> list[str]:
        if not self.cors_allow_origins.strip():
            return []
        return [o.strip() for o in self.cors_allow_origins.split(",") if o.strip()]

    @model_validator(mode="after")
    def validate_production_safety(self) -> Settings:
        self.database_url = normalize_database_url(self.database_url)
        if self.app_env in ("staging", "production"):
            if self.database_url.startswith("sqlite"):
                raise ValueError(
                    "SQLite is forbidden in staging/production. Configure PostgreSQL DATABASE_URL."
                )
            if (
                not self.secret_key
                or self.secret_key.startswith("dev-only")
                or len(self.secret_key) < 32
            ):
                raise ValueError(
                    "SECRET_KEY must be a strong random secret (>= 32 chars) in staging/production."
                )
            if self.allow_demo_login:
                raise ValueError("ALLOW_DEMO_LOGIN must be False in staging/production.")
            if self.email_transport == "sandbox_memory":
                raise ValueError("sandbox_memory email transport is forbidden in staging/production.")
            if not self.database_url.startswith("postgresql+psycopg://") or (
                self.database_url == type(self).model_fields["database_url"].default
            ):
                raise ValueError("Set DATABASE_URL to a dedicated PostgreSQL database.")
            url = urlsplit(self.public_base_url)
            if (
                url.scheme != "https" or not url.hostname or url.username is not None
                or url.path not in ("", "/") or url.query or url.fragment
            ):
                raise ValueError("PUBLIC_BASE_URL must be a single HTTPS origin.")
            if self.debug or self.db_echo:
                raise ValueError("DEBUG and DB_ECHO must be disabled outside development/test.")
        if self.is_production:
            if len(self.secret_key.strip()) < 48 or self.secret_key.lower().startswith("change_me"):
                raise ValueError("Set a fresh random SECRET_KEY of at least 48 characters.")
            if not self.cookie_secure or self.session_cookie_samesite != "lax" or self.session_cookie_domain:
                raise ValueError("Production requires Secure, SameSite=Lax, host-only cookies.")
            if not self.rate_limit_enabled:
                raise ValueError("Production requires RATE_LIMIT_ENABLED=true.")
            if self.email_transport != "smtp" or self.smtp_use_tls == self.smtp_use_ssl:
                raise ValueError("Production requires SMTP with either STARTTLS or implicit TLS.")
            if not all(v.strip() for v in (self.smtp_host, self.smtp_username, self.smtp_password)) or (
                "@" not in self.smtp_from_email or self.smtp_from_email.endswith(".local")
            ):
                raise ValueError("Configure a dedicated SMTP account and sender.")
        return self


@lru_cache
def get_settings() -> Settings:
    return Settings()
