
FROM python:3.13-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:0.12.22 /uv /uvx /bin/

ENV UV_LINK_MODE=copy \
    UV_CACHE_DIR=/tmp/uv-cache \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

WORKDIR /app

# Give the runtime user ownership of the application directory
RUN chown nobody:nogroup /app

# Copy the RAG worker project with appropriate ownership
COPY --chown=nobody:nogroup platform/rag-worker/ ./

# Install locked production dependencies and the project
RUN uv sync --frozen --no-dev \
    && uv cache clean

# Prepare writable model cache for the runtime user
RUN mkdir -p /app/model-cache \
    && chown nobody:nogroup /app/model-cache

# Run as non-root
USER nobody

CMD ["uv", "run", "--no-sync", "python", "worker.py"]
