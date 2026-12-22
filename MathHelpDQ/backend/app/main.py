"""FastAPI application factory for MathHelp1 Modular Monolith (same-origin API + public static UI)."""

from __future__ import annotations

from pathlib import Path

from fastapi import APIRouter, FastAPI, HTTPException, Request, Response, status
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles

from app.config import Settings, get_settings
from app.database import init_db_runtime
from app.logging_config import configure_logging, request_id_ctx
from app.middleware.security import SecurityAndRequestIDMiddleware
from app.routers import admin, auth, content, feedback, health, math_tools, practice, profile, progress

PUBLIC_HTML_PAGES = {
    "index.html",
    "app.html",
    "login.html",
    "register.html",
    "create-account.html",
    "settings.html",
}


def create_app(settings_override: Settings | None = None) -> FastAPI:
    settings = settings_override or get_settings()
    configure_logging("DEBUG" if settings.debug else "INFO")
    init_db_runtime(settings)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_release,
        docs_url="/api/v1/docs" if not settings.is_production else None,
        redoc_url="/api/v1/redoc" if not settings.is_production else None,
        openapi_url="/api/v1/openapi.json" if not settings.is_production else None,
    )
    app.state.settings = settings
    if settings_override is not None:
        app.dependency_overrides[get_settings] = lambda: settings

    app.add_middleware(SecurityAndRequestIDMiddleware, settings=settings)

    if settings.cors_origins_list:
        app.add_middleware(
            CORSMiddleware,
            allow_origins=settings.cors_origins_list,
            allow_credentials=True,
            allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
            allow_headers=["Content-Type", "X-CSRF-Token", "X-Request-ID"],
        )

    @app.exception_handler(HTTPException)
    async def http_exception_handler(_request: Request, exc: HTTPException) -> JSONResponse:
        detail = exc.detail
        if isinstance(detail, str):
            detail = {"code": f"HTTP_{exc.status_code}", "message": detail}
        return JSONResponse(
            status_code=exc.status_code,
            content={"detail": detail, "request_id": request_id_ctx.get("-")},
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def validation_exception_handler(
        _request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        errors = [
            {
                "field": ".".join(str(p) for p in err.get("loc", ())),
                "message": err.get("msg", "Dữ liệu không hợp lệ."),
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content={
                "detail": {
                    "code": "VALIDATION_ERROR",
                    "message": "Dữ liệu gửi lên không hợp lệ. Vui lòng kiểm tra lại.",
                    "errors": errors,
                },
                "request_id": request_id_ctx.get("-"),
            },
        )

    # API v1 router
    api_v1 = APIRouter(prefix="/api/v1")
    api_v1.include_router(health.router)
    api_v1.include_router(auth.router)
    api_v1.include_router(profile.router)
    api_v1.include_router(content.router)
    api_v1.include_router(practice.router)
    api_v1.include_router(progress.router)
    api_v1.include_router(feedback.router)
    api_v1.include_router(math_tools.router)
    api_v1.include_router(admin.router)
    app.include_router(api_v1)

    # Strict API 404 JSON fallback — NEVER return frontend HTML for /api/* misses
    @app.api_route(
        "/api/{rest_of_path:path}",
        methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS", "HEAD"],
        include_in_schema=False,
    )
    async def api_not_found(rest_of_path: str) -> JSONResponse:
        return JSONResponse(
            status_code=status.HTTP_404_NOT_FOUND,
            content={
                "detail": {
                    "code": "API_ROUTE_NOT_FOUND",
                    "message": f"Không tìm thấy endpoint /api/{rest_of_path}",
                },
                "request_id": request_id_ctx.get("-"),
            },
        )

    # Safe static frontend serving — ONLY explicit public directories & HTML pages, NEVER repo root!
    frontend_root = Path(settings.frontend_root).resolve()
    for subdir in ("css", "assets"):
        dir_path = frontend_root / subdir
        if dir_path.is_dir():
            app.mount(f"/{subdir}", StaticFiles(directory=str(dir_path)), name=f"static-{subdir}")

    @app.get("/js/{filename}", include_in_schema=False)
    async def serve_script(filename: str) -> FileResponse:
        # The two legacy seed sources contain answer keys. Match the image's allowlist.
        if filename not in {
            "api-client.js", "app.js", "auth.js", "landing.js", "math-engine.js",
            "math-render.js", "models-3d.js", "settings.js", "storage.js", "ui-fx.js",
        }:
            raise HTTPException(status_code=404, detail="Not found")
        return FileResponse(frontend_root / "js" / filename)

    @app.get("/robots.txt", include_in_schema=False)
    async def serve_robots_txt() -> Response:
        if settings.is_staging:
            body = "User-agent: *\nDisallow: /\n"
        else:
            body = "User-agent: *\nAllow: /\nDisallow: /api/\n"
        return Response(content=body, media_type="text/plain; charset=utf-8")

    @app.get("/favicon.ico", include_in_schema=False)
    async def serve_favicon() -> Response:
        svg = (
            '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">'
            '<rect width="24" height="24" rx="5" fill="#2a2b2f"/>'
            '<path d="M5 17L12 6l7 11" stroke="#e2705a" stroke-width="2.4" fill="none" stroke-linecap="round"/>'
            "</svg>"
        )
        return Response(content=svg, media_type="image/svg+xml")

    @app.get("/", include_in_schema=False)
    async def serve_root() -> FileResponse:
        return FileResponse(frontend_root / "index.html", media_type="text/html; charset=utf-8")

    @app.get("/{page_name}", include_in_schema=False)
    async def serve_public_html(page_name: str) -> FileResponse:
        if page_name in PUBLIC_HTML_PAGES:
            target = frontend_root / page_name
            if target.is_file():
                return FileResponse(target, media_type="text/html; charset=utf-8")
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "NOT_FOUND", "message": "Trang không tồn tại."},
        )

    return app


app = create_app()
