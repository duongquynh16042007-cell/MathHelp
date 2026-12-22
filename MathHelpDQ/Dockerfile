# Non-root production container for MathHelp1 Modular Monolith (FastAPI + Public Static UI)
FROM python:3.13-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PYTHONPATH=/app/backend

WORKDIR /app

# Create unprivileged system user
RUN addgroup --system --gid 10001 appgroup \
    && adduser --system --uid 10001 --ingroup appgroup --no-create-home appuser

# Install pinned production dependencies only
COPY backend/requirements.txt /app/backend/requirements.txt
RUN pip install --upgrade pip \
    && pip install -r /app/backend/requirements.txt

# Copy backend code, migrations, and canonical seed (NO .env, NO tests, NO .git)
COPY backend/alembic.ini /app/backend/alembic.ini
COPY backend/alembic /app/backend/alembic
COPY backend/app /app/backend/app
COPY backend/content/seed_data.json /app/backend/content/seed_data.json

# Copy ONLY explicit public frontend files (never mount entire repository root)
COPY index.html app.html login.html register.html create-account.html settings.html /app/
COPY css /app/css
COPY js/api-client.js js/app.js js/auth.js js/landing.js js/math-engine.js js/math-render.js js/models-3d.js js/settings.js js/storage.js js/ui-fx.js /app/js/
COPY assets /app/assets

RUN chown -R appuser:appgroup /app

USER appuser
WORKDIR /app/backend

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import os, urllib.request, sys; p = os.environ.get('PORT', '8000'); r = urllib.request.urlopen(f'http://127.0.0.1:{p}/api/v1/health/live', timeout=3); sys.exit(0 if r.status == 200 else 1)"

CMD ["sh", "-c", "exec uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8000} --proxy-headers --forwarded-allow-ips='*'"]
