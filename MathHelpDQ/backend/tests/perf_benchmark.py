"""Section 14E — Local Bounded Performance Benchmark (Content API vs Math API, separating cold start)."""

from __future__ import annotations

import concurrent.futures
import json
import os
import platform
import socket
import statistics
import subprocess
import sys
import tempfile
import time
import urllib.request
from pathlib import Path

from app.config import BACKEND_DIR


def _free_port() -> int:
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.bind(("127.0.0.1", 0))
        return int(s.getsockname()[1])


def _timed_request(url: str, body: dict | None = None) -> float:
    data = json.dumps(body).encode("utf-8") if body is not None else None
    headers = {"Content-Type": "application/json"} if data is not None else {}
    req = urllib.request.Request(url, data=data, headers=headers, method="POST" if data else "GET")
    t0 = time.perf_counter()
    with urllib.request.urlopen(req, timeout=10) as r:
        assert r.status == 200
        r.read()
    return (time.perf_counter() - t0) * 1000.0


def _percentile(values: list[float], pct: float) -> float:
    ordered = sorted(values)
    idx = min(len(ordered) - 1, max(0, int(round((pct / 100.0) * (len(ordered) - 1)))))
    return round(ordered[idx], 2)


def main() -> None:
    port = _free_port()
    base = f"http://127.0.0.1:{port}"
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as tmpdir:
        env = os.environ.copy()
        env.update(
            {
                "APP_ENV": "test",
                "DATABASE_URL": f"sqlite:///{(Path(tmpdir) / 'perf.db').as_posix()}",
                "SECRET_KEY": "perf-local-only-secret-key-at-least-32-chars",
                "EMAIL_TRANSPORT": "sandbox_memory",
                "RATE_LIMIT_ENABLED": "false",
            }
        )
        subprocess.run([sys.executable, "-m", "alembic", "upgrade", "head"], cwd=str(BACKEND_DIR), env=env, check=True)
        subprocess.run([sys.executable, "-m", "app.cli", "seed"], cwd=str(BACKEND_DIR), env=env, check=True)

        t_boot = time.perf_counter()
        proc = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(port), "--log-level", "error"],
            cwd=str(BACKEND_DIR),
            env=env,
        )
        try:
            while True:
                try:
                    with urllib.request.urlopen(f"{base}/api/v1/health/ready", timeout=2) as r:
                        if r.status == 200:
                            break
                except Exception:
                    time.sleep(0.05)
            cold_start_ms = round((time.perf_counter() - t_boot) * 1000.0, 2)

            # Warmup 3 requests
            for _ in range(3):
                _timed_request(f"{base}/api/v1/lessons/9")
                _timed_request(
                    f"{base}/api/v1/math/svd",
                    {"matrix_a": [[14, 10, 19], [-2, 20, 8]]},
                )

            concurrency = 4
            n_reqs = 40

            with concurrent.futures.ThreadPoolExecutor(max_workers=concurrency) as ex:
                content_lat = list(
                    ex.map(lambda _: _timed_request(f"{base}/api/v1/lessons/9"), range(n_reqs))
                )
                math_lat = list(
                    ex.map(
                        lambda _: _timed_request(
                            f"{base}/api/v1/math/svd",
                            {"matrix_a": [[14, 10, 19], [-2, 20, 8]]},
                        ),
                        range(n_reqs),
                    )
                )

            report = {
                "host": {
                    "os": platform.platform(),
                    "python": platform.python_version(),
                    "cpu_count": os.cpu_count(),
                    "db_backend": "local_sqlite_benchmark_only",
                },
                "cold_start_ms": cold_start_ms,
                "concurrency": concurrency,
                "requests_per_endpoint": n_reqs,
                "content_api_get_lesson_9_ms": {
                    "p50": _percentile(content_lat, 50),
                    "p95": _percentile(content_lat, 95),
                    "mean": round(statistics.mean(content_lat), 2),
                },
                "math_api_post_svd_ms": {
                    "p50": _percentile(math_lat, 50),
                    "p95": _percentile(math_lat, 95),
                    "mean": round(statistics.mean(math_lat), 2),
                },
            }
            print(json.dumps(report, indent=2, ensure_ascii=False))
        finally:
            proc.terminate()
            proc.wait(timeout=5)


if __name__ == "__main__":
    main()
