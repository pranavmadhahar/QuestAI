"""
main.py

FastAPI application entrypoint.

Responsibilities:
- Initialize application resources
- Manage the checkpointer lifecycle
- Create the main agent
- Configure middleware
- Register API routers
"""
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.responses import JSONResponse
from openai import AsyncOpenAI, RateLimitError

from core.checkpointer import get_checkpointer
from core.database import close_pool, open_pool
from src.api import ai_service, health
from src.api.oauth_routes import router as oauth_router
from tool_registry.all_tools import load_tools


logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Initialize application resources and manage their lifecycle."""

    moderation_client = None

    try:
        # Initialize shared resources.
        open_pool()

        moderation_client = AsyncOpenAI()
        app.state.moderation_client = moderation_client

        await load_tools()

        # Import workflows after MCP tools have been initialized.
        from workflows.nodes.main_agent import create_main_agent
        from workflows.graphs.test_graph import create_test_graph

        async with get_checkpointer() as checkpointer:
            await checkpointer.setup()

            # Register compiled workflows for access through app.state.
            app.state.test_graph = create_test_graph(
                checkpointer=checkpointer
            )
            app.state.deep_agent = create_main_agent(checkpointer)

            yield

    finally:
        if moderation_client is not None:
            await moderation_client.close()

        close_pool()


app = FastAPI(lifespan=lifespan)


@app.exception_handler(RateLimitError)
async def handle_rate_limit(request, exc):
    """Return a service-unavailable response for OpenAI rate-limit errors."""

    logger.warning(
        "OpenAI rate limit or quota error on %s",
        request.url.path,
    )

    return JSONResponse(
        status_code=503,
        content={
            "code": "AI_PROVIDER_UNAVAILABLE",
            "message": "AI service is temporarily unavailable. Please try again later.",
        },
    )


@app.exception_handler(Exception)
async def handle_unexpected_error(request, exc):
    """Log unexpected exceptions and return a generic server-error response."""

    logger.exception(
        "Unhandled error on %s",
        request.url.path,
    )

    return JSONResponse(
        status_code=500,
        content={
            "code": "INTERNAL_SERVER_ERROR",
            "message": "Something went wrong. Please try again later.",
        },
    )

app.include_router(health.router)

app.include_router(
    ai_service.router,
    prefix="/ai-service",
    tags=["ai-service"],
)

app.include_router(
    oauth_router, 
    prefix="/ai-service",
)