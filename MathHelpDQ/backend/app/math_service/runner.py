"""Isolated, concurrency-bounded, hard-timeout math computation runner.

Runs NumPy/SciPy/SymPy tasks off the asyncio event loop. When timeout is exceeded,
the child worker process is forcefully terminated so runaway CPU work truly stops.
"""

from __future__ import annotations

import asyncio
import multiprocessing as mp
import queue
import time
from typing import Any

from fastapi import HTTPException, status

from app.math_service.engine import verify_projection, verify_svd, verify_symmetric


def _worker_entrypoint(task_name: str, kwargs: dict[str, Any], out_q: mp.Queue) -> None:
    try:
        if task_name == "projection":
            res, inv = verify_projection(**kwargs)
        elif task_name == "svd":
            res, inv = verify_svd(**kwargs)
        elif task_name == "symmetric":
            res, inv = verify_symmetric(**kwargs)
        else:
            raise ValueError(f"Unknown math task: {task_name}")
        out_q.put(("ok", res, inv))
    except Exception as exc:  # noqa: BLE001
        out_q.put(("err", f"{type(exc).__name__}: {exc}", None))


class MathTaskRunner:
    def __init__(self, max_concurrency: int = 4, timeout_seconds: float = 5.0) -> None:
        self._max_concurrency = max(1, max_concurrency)
        self._timeout = max(0.5, timeout_seconds)
        self._sem: asyncio.Semaphore | None = None

    def _get_semaphore(self) -> asyncio.Semaphore:
        if self._sem is None:
            self._sem = asyncio.Semaphore(self._max_concurrency)
        return self._sem

    def _run_in_isolated_process(
        self, task_name: str, kwargs: dict[str, Any]
    ) -> tuple[dict[str, Any], dict[str, Any], float]:
        t0 = time.perf_counter()
        ctx = mp.get_context("spawn")
        out_q: mp.Queue = ctx.Queue(maxsize=1)
        proc = ctx.Process(target=_worker_entrypoint, args=(task_name, kwargs, out_q), daemon=True)
        proc.start()
        proc.join(timeout=self._timeout)
        if proc.is_alive():
            proc.terminate()
            proc.join(timeout=1.0)
            if proc.is_alive():
                proc.kill()
                proc.join(timeout=0.5)
            raise TimeoutError("Phép tính vượt quá giới hạn thời gian máy chủ.")

        try:
            tag, first, second = out_q.get_nowait()
        except queue.Empty as exc:
            raise RuntimeError("Tiến trình tính toán kết thúc mà không trả kết quả.") from exc
        finally:
            out_q.close()

        elapsed_ms = round((time.perf_counter() - t0) * 1000.0, 2)
        if tag == "err":
            raise RuntimeError(str(first))
        return first, second, elapsed_ms

    def _run_direct(
        self, task_name: str, kwargs: dict[str, Any]
    ) -> tuple[dict[str, Any], dict[str, Any], float]:
        """Fast threadpool path for tiny matrices (<= 4x4) with no SymPy blowup risk."""
        t0 = time.perf_counter()
        if task_name == "projection":
            res, inv = verify_projection(**kwargs)
        elif task_name == "svd":
            res, inv = verify_svd(**kwargs)
        elif task_name == "symmetric":
            res, inv = verify_symmetric(**kwargs)
        else:
            raise ValueError(f"Unknown math task: {task_name}")
        return res, inv, round((time.perf_counter() - t0) * 1000.0, 2)

    async def execute(
        self,
        task_name: str,
        kwargs: dict[str, Any],
        isolate_process: bool = False,
    ) -> tuple[dict[str, Any], dict[str, Any], float]:
        sem = self._get_semaphore()
        try:
            await asyncio.wait_for(sem.acquire(), timeout=self._timeout)
        except TimeoutError as exc:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail={
                    "code": "MATH_WORKER_BUSY",
                    "message": "Máy chủ tính toán đang bận. Vui lòng thử lại sau giây lát.",
                },
            ) from exc

        try:
            if isolate_process:
                return await asyncio.to_thread(self._run_in_isolated_process, task_name, kwargs)
            return await asyncio.wait_for(
                asyncio.to_thread(self._run_direct, task_name, kwargs),
                timeout=self._timeout,
            )
        except TimeoutError as exc:
            raise HTTPException(
                status_code=status.HTTP_504_GATEWAY_TIMEOUT,
                detail={
                    "code": "MATH_COMPUTE_TIMEOUT",
                    "message": "Phép tính vượt quá thời gian xử lý cho phép.",
                },
            ) from exc
        finally:
            sem.release()
