
FROM node:24-bookworm-slim

# Install uv
COPY --from=ghcr.io/astral-sh/uv:0.12.22 /uv /uvx /bin/

ENV UV_PYTHON_INSTALL_DIR=/opt/uv/python \
    UV_LINK_MODE=copy \
    UV_PYTHON=3.13 \
    PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1

# System dependencies
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        libgomp1 \
    && rm -rf /var/lib/apt/lists/*

# Install Python 3.13
RUN uv python install 3.13

WORKDIR /app

# Preserve the existing repository structure
COPY platform/ai-service/ /app/platform/ai-service/
COPY platform/mcp/ /app/platform/mcp/

# Install Python projects using their lockfiles
RUN uv sync --project /app/platform/ai-service --frozen --no-dev \
    && uv sync --project /app/platform/mcp/server/math --frozen --no-dev \
    && uv sync --project /app/platform/mcp/server/filesystem --frozen --no-dev

# Install Knowledge Graph Node dependencies
RUN npm --prefix /app/platform/mcp/server/knowledgegraph ci --omit=dev

# Allow the non-root user to run the services
RUN chown -R node:node /app/platform/ai-service /app/platform/mcp

USER node

WORKDIR /app/platform/ai-service

EXPOSE 8000

CMD ["uv", "run", "--no-sync", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]
