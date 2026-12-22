"""Liveness and readiness operational endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends, status
from fastapi.responses import JSONResponse

from app.config import Settings, get_settings
from app.database import check_db_ready

router = APIRouter(prefix="/health", tags=["Operations"])


@router.get("/live")
def health_live(settings: Settings = Depends(get_settings)) -> dict[str, str]:
    return {
        "status": "live",
        "release": settings.app_release,
        "env": settings.app_env,
    }


@router.get("/ready")
def health_ready(settings: Settings = Depends(get_settings)) -> JSONResponse:
    ok, db_detail = check_db_ready()
    code = status.HTTP_200_OK if ok else status.HTTP_503_SERVICE_UNAVAILABLE
    return JSONResponse(
        status_code=code,
        content={
            "status": "ready" if ok else "degraded",
            "database": db_detail,
            "release": settings.app_release,
        },
    )
