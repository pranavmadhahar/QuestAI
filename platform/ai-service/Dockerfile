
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
        libpq5 \
        python3 \
        make \
        g++ \
    && rm -rf /var/lib/apt/lists/*

# Install Python 3.13
RUN uv python install 3.13

# Prepare application directory for the non-root user
WORKDIR /app

RUN chown node:node /app

USER node

# Preserve the existing repository structure
COPY --chown=node:node platform/ai-service/ /app/platform/ai-service/
COPY --chown=node:node platform/mcp/ /app/platform/mcp/

# Install Python projects using their lockfiles
RUN uv sync --project /app/platform/ai-service --frozen --no-dev \
    && uv sync --project /app/platform/mcp/server/math --frozen --no-dev \
    && uv sync --project /app/platform/mcp/server/filesystem --frozen --no-dev \
    && uv cache clean

# Install production dependencies without running the package's prepare script
RUN npm --prefix /app/platform/mcp/server/knowledgegraph ci --omit=dev --ignore-scripts \
    && npm --prefix /app/platform/mcp/server/knowledgegraph rebuild better-sqlite3

WORKDIR /app/platform/ai-service

EXPOSE 8000

CMD ["uv", "run", "--no-sync", "uvicorn", "src.main:app", "--host", "0.0.0.0", "--port", "8000"]
