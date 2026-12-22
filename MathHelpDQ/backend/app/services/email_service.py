"""Email delivery service with SMTP / Mailpit sandbox support and honest failure reporting."""

from __future__ import annotations

import logging
import smtplib
import ssl
from dataclasses import dataclass, field
from email.message import EmailMessage

from app.config import Settings
from app.logging_config import log_event

logger = logging.getLogger("mathhelp.email")


@dataclass
class SentEmailRecord:
    to_email: str
    subject: str
    text_body: str
    purpose: str
    meta: dict[str, str] = field(default_factory=dict)


@dataclass
class EmailDispatchResult:
    sent: bool
    error: str | None = None


# In-memory mailbox used ONLY when EMAIL_TRANSPORT=sandbox_memory (dev/pytest)
_SANDBOX_OUTBOX: list[SentEmailRecord] = []


def get_sandbox_outbox() -> list[SentEmailRecord]:
    return _SANDBOX_OUTBOX


def clear_sandbox_outbox() -> None:
    _SANDBOX_OUTBOX.clear()


def send_email(
    settings: Settings,
    to_email: str,
    subject: str,
    text_body: str,
    purpose: str,
    meta: dict[str, str] | None = None,
) -> EmailDispatchResult:
    """Send an email via configured transport. Never falsely reports sent=True on failure."""
    if settings.email_transport == "disabled":
        log_event(
            logger,
            logging.WARNING,
            "email_transport_disabled",
            purpose=purpose,
        )
        return EmailDispatchResult(sent=False, error="EMAIL_TRANSPORT_DISABLED")

    if settings.email_transport == "sandbox_memory":
        if settings.app_env in ("staging", "production"):
            return EmailDispatchResult(sent=False, error="SANDBOX_FORBIDDEN_IN_PROD")
        _SANDBOX_OUTBOX.append(
            SentEmailRecord(
                to_email=to_email,
                subject=subject,
                text_body=text_body,
                purpose=purpose,
                meta=meta or {},
            )
        )
        log_event(logger, logging.INFO, "email_captured_sandbox", purpose=purpose)
        return EmailDispatchResult(sent=True)

    msg = EmailMessage()
    msg["From"] = f"{settings.smtp_from_name} <{settings.smtp_from_email}>"
    msg["To"] = to_email
    msg["Subject"] = subject
    msg.set_content(text_body)

    try:
        if settings.smtp_use_ssl:
            with smtplib.SMTP_SSL(
                settings.smtp_host,
                settings.smtp_port,
                timeout=settings.smtp_timeout_seconds,
                context=ssl.create_default_context(),
            ) as server:
                if settings.smtp_username:
                    server.login(settings.smtp_username, settings.smtp_password)
                server.send_message(msg)
        else:
            with smtplib.SMTP(
                settings.smtp_host,
                settings.smtp_port,
                timeout=settings.smtp_timeout_seconds,
            ) as server:
                if settings.smtp_use_tls:
                    server.starttls(context=ssl.create_default_context())
                if settings.smtp_username:
                    server.login(settings.smtp_username, settings.smtp_password)
                server.send_message(msg)
        log_event(logger, logging.INFO, "email_sent_smtp", purpose=purpose)
        return EmailDispatchResult(sent=True)
    except Exception as exc:  # noqa: BLE001
        log_event(
            logger,
            logging.ERROR,
            "email_smtp_failed",
            purpose=purpose,
            error_type=type(exc).__name__,
        )
        return EmailDispatchResult(sent=False, error=type(exc).__name__)
