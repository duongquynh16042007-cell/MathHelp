"""HTTP security headers, Request ID correlation, body size guard, and sliding-window rate limiter."""

from __future__ import annotations

import logging
import time
import uuid
from collections import defaultdict, deque

from fastapi import HTTPException, Request, Response, status
from starlette.middleware.base import BaseHTTPMiddleware, RequestResponseEndpoint
from starlette.responses import JSONResponse

from app.config import Settings
from app.logging_config import log_event, request_id_ctx

logger = logging.getLogger("mathhelp.http")


class SlidingWindowRateLimiter:
    """In-memory per-process sliding-window rate limiter (sufficient for single-instance monolith)."""

    def __init__(self) -> None:
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        cutoff = now - window_seconds
        dq = self._buckets[key]
        while dq and dq[0] < cutoff:
            dq.popleft()
        if len(dq) >= limit:
            retry_after = max(1, int(window_seconds - (now - dq[0])))
            return False, retry_after
        dq.append(now)
        return True, 0

    def reset(self) -> None:
        self._buckets.clear()


rate_limiter = SlidingWindowRateLimiter()


def enforce_rate_limit(request: Request, bucket: str, limit: int, settings: Settings) -> None:
    if not settings.rate_limit_enabled:
        return
    client_ip = request.client.host if request.client else "unknown"
    forwarded = request.headers.get("X-Forwarded-For")
    if forwarded:
        client_ip = forwarded.split(",")[0].strip()
    allowed, retry_after = rate_limiter.check(f"{bucket}:{client_ip}", limit=limit, window_seconds=60)
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "code": "RATE_LIMIT_EXCEEDED",
                "message": f"Bạn gửi yêu cầu quá nhanh. Vui lòng thử lại sau {retry_after} giây.",
                "retry_after_seconds": retry_after,
            },
            headers={"Retry-After": str(retry_after)},
        )


class SecurityAndRequestIDMiddleware(BaseHTTPMiddleware):
    def __init__(self, app, settings: Settings) -> None:  # type: ignore[no-untyped-def]
        super().__init__(app)
        self.settings = settings

    async def dispatch(self, request: Request, call_next: RequestResponseEndpoint) -> Response:
        req_id = request.headers.get("X-Request-ID") or uuid.uuid4().hex
        token = request_id_ctx.set(req_id)
        t0 = time.perf_counter()

        try:
            # Enforce request body size limit early
            content_length = request.headers.get("content-length")
            if content_length is not None:
                try:
                    if int(content_length) > self.settings.max_request_body_bytes:
                        return JSONResponse(
                            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
                            content={
                                "detail": {
                                    "code": "PAYLOAD_TOO_LARGE",
                                    "message": "Kích thước dữ liệu gửi lên vượt quá giới hạn cho phép.",
                                },
                                "request_id": req_id,
                            },
                            headers={"X-Request-ID": req_id},
                        )
                except ValueError:
                    pass

            response = await call_next(request)
        except Exception as exc:  # noqa: BLE001
            log_event(
                logger,
                logging.ERROR,
                "unhandled_exception",
                request_id=req_id,
                method=request.method,
                path=request.url.path,
                exc_type=type(exc).__name__,
            )
            response = JSONResponse(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                content={
                    "detail": {
                        "code": "INTERNAL_SERVER_ERROR",
                        "message": "Đã xảy ra lỗi hệ thống nội bộ. Vui lòng thử lại sau.",
                    },
                    "request_id": req_id,
                },
            )
        finally:
            elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
            request_id_ctx.reset(token)

        # Security headers verified compatible with MathHelp1 HTML/CSS math & Canvas 3D
        response.headers["X-Request-ID"] = req_id
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Permissions-Policy"] = "camera=(), microphone=(), geolocation=()"
        # Strict script-src 'self' (no eval, no inline scripts). Style allows inline attributes used by MathHelp1 UI.
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; "
            "script-src 'self'; "
            "style-src 'self' 'unsafe-inline'; "
            "img-src 'self' data:; "
            "font-src 'self' data:; "
            "connect-src 'self'; "
            "object-src 'none'; "
            "base-uri 'self'; "
            "frame-ancestors 'none'; "
            "form-action 'self'"
        )
        if self.settings.is_production or self.settings.is_staging:
            response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        if self.settings.is_staging:
            response.headers["X-Robots-Tag"] = "noindex, nofollow"

        if response.status_code >= 500:
            log_event(
                logger,
                logging.ERROR,
                "http_5xx",
                method=request.method,
                path=request.url.path,
                status_code=response.status_code,
                latency_ms=elapsed_ms,
                request_id=req_id,
            )
        elif request.url.path.startswith("/api/"):
            log_event(
                logger,
                logging.INFO,
                "api_request",
                method=request.method,
                path=request.url.path,
                status_code=response.status_code,
                latency_ms=elapsed_ms,
                request_id=req_id,
            )

        return response
