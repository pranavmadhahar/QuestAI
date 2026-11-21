FROM python:3.13-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:0.12.22 /uv /uvx /bin/

ENV UV_LINK_MODE=copy \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Copy the RAG worker project
COPY platform/rag-worker/ ./

# Install locked production dependencies and the project
RUN uv sync --frozen --no-dev

# Prepare model cache and configure permissions
RUN mkdir -p /app/model-cache \
    && chown -R nobody:nogroup /app

# Run as non-root
USER nobody

CMD ["uv", "run", "--no-sync", "python", "worker.py"]
