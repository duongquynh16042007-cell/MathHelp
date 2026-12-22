"""Optional server-side mathematical verification endpoints for the 3 MathHelp1 tools."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Request

from app.config import Settings, get_settings
from app.math_service.runner import MathTaskRunner
from app.middleware.security import enforce_rate_limit
from app.schemas.math_tools import (
    MathVerifyResponse,
    ProjectionVerifyRequest,
    SvdVerifyRequest,
    SymmetricVerifyRequest,
)

router = APIRouter(prefix="/math", tags=["Math Verification"])

_runner: MathTaskRunner | None = None


def _get_runner(settings: Settings) -> MathTaskRunner:
    global _runner
    if _runner is None:
        _runner = MathTaskRunner(
            max_concurrency=settings.math_max_concurrency,
            timeout_seconds=settings.math_worker_timeout_seconds,
        )
    return _runner


@router.post("/projection", response_model=MathVerifyResponse)
async def verify_projection_endpoint(
    payload: ProjectionVerifyRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
) -> MathVerifyResponse:
    enforce_rate_limit(request, "math_verify", settings.rate_limit_math_per_minute, settings)
    runner = _get_runner(settings)
    pts = [{"t": p.t, "y": p.y} for p in payload.points] if payload.points else None
    is_large = (
        payload.matrix_a is not None
        and (len(payload.matrix_a) > 4 or len(payload.matrix_a[0]) > 4)
    )
    res, inv, elapsed_ms = await runner.execute(
        "projection",
        {
            "mode": payload.mode,
            "matrix_a": payload.matrix_a,
            "vector_b": payload.vector_b,
            "points": pts,
            "degree": payload.degree,
        },
        isolate_process=is_large,
    )
    return MathVerifyResponse(
        engine="scipy+numpy+sympy",
        mode=payload.mode,
        verified=bool(inv.get("invariants_passed", False)),
        result=res,
        invariants=inv,
        compute_ms=elapsed_ms,
        credits_awarded=False,
    )


@router.post("/svd", response_model=MathVerifyResponse)
async def verify_svd_endpoint(
    payload: SvdVerifyRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
) -> MathVerifyResponse:
    enforce_rate_limit(request, "math_verify", settings.rate_limit_math_per_minute, settings)
    runner = _get_runner(settings)
    is_large = len(payload.matrix_a) > 4 or len(payload.matrix_a[0]) > 4
    res, inv, elapsed_ms = await runner.execute(
        "svd",
        {"matrix_a": payload.matrix_a},
        isolate_process=is_large,
    )
    return MathVerifyResponse(
        engine="scipy+numpy",
        mode="svd_moore_penrose",
        verified=bool(inv.get("invariants_passed", False)),
        result=res,
        invariants=inv,
        compute_ms=elapsed_ms,
        credits_awarded=False,
    )


@router.post("/symmetric", response_model=MathVerifyResponse)
async def verify_symmetric_endpoint(
    payload: SymmetricVerifyRequest,
    request: Request,
    settings: Settings = Depends(get_settings),
) -> MathVerifyResponse:
    enforce_rate_limit(request, "math_verify", settings.rate_limit_math_per_minute, settings)
    runner = _get_runner(settings)
    is_large = len(payload.matrix_a) > 4
    res, inv, elapsed_ms = await runner.execute(
        "symmetric",
        {"matrix_a": payload.matrix_a},
        isolate_process=is_large,
    )
    return MathVerifyResponse(
        engine="scipy+numpy",
        mode="symmetric_cholesky_norms",
        verified=bool(inv.get("invariants_passed", False)),
        result=res,
        invariants=inv,
        compute_ms=elapsed_ms,
        credits_awarded=False,
    )
