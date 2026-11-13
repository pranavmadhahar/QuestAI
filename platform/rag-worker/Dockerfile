
FROM python:3.13-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:0.12.22 /uv /uvx /bin/

ENV UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Copy project files
COPY platform/rag-worker/pyproject.toml platform/rag-worker/uv.lock ./
COPY platform/rag-worker/ ./

# Install locked production dependencies
RUN uv sync --frozen --no-dev

# Run as non-root
RUN mkdir -p /app/model-cache \
    && chown -R nobody:nogroup /app

USER nobody

CMD ["uv", "run", "--no-sync", "python", "worker.py"]
