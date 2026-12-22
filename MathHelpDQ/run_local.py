"""One-command local full-stack launcher for MathHelp1 (Windows & Linux)."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
BACKEND = ROOT / "backend"


def _venv_python() -> Path:
    if os.name == "nt":
        return BACKEND / ".venv" / "Scripts" / "python.exe"
    return BACKEND / ".venv" / "bin" / "python"


def main() -> int:
    py = _venv_python()
    if not py.is_file():
        py = Path(sys.executable)

    port = os.environ.get("PORT", "8000")
    env = os.environ.copy()
    env.setdefault("APP_ENV", "development")
    env.setdefault("DATABASE_URL", "sqlite:///./local_dev.db")
    env.setdefault("SECRET_KEY", "local-dev-only-secret-key-at-least-32-chars")
    env.setdefault("EMAIL_TRANSPORT", "sandbox_memory")
    env.setdefault("PUBLIC_BASE_URL", f"http://127.0.0.1:{port}")

    print("[1/3] Running Alembic migrations...")
    subprocess.run([str(py), "-m", "alembic", "upgrade", "head"], cwd=str(BACKEND), env=env, check=True)

    print("[2/3] Seeding 4 chapters, 13 lessons, 29 questions (idempotent)...")
    subprocess.run([str(py), "-m", "app.cli", "seed"], cwd=str(BACKEND), env=env, check=True)

    print(f"[3/3] Starting MathHelp1 Full-Stack at http://127.0.0.1:{port}")
    return subprocess.call(
        [str(py), "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", str(port)],
        cwd=str(BACKEND),
        env=env,
    )


if __name__ == "__main__":
    raise SystemExit(main())
