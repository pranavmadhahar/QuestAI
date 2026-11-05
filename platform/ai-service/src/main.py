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
import logging

from fastapi.responses import JSONResponse
from openai import RateLimitError

from contextlib import asynccontextmanager

from fastapi import FastAPI

from core.checkpointer import get_checkpointer
from core.database import open_pool, close_pool

from src.api.oauth_routes import router as oauth_router
from src.api import health, ai_service

from tool_registry.all_tools import load_tools


logger = logging.getLogger(__name__)

@asynccontextmanager
async def lifespan(app: FastAPI):
    try:
        open_pool()
        await load_tools()

        from workflows.nodes.main_agent import create_main_agent
        from workflows.graphs.test_graph import create_test_graph

        async with get_checkpointer() as checkpointer:
            await checkpointer.setup()

            app.state.test_graph = create_test_graph(
                checkpointer=checkpointer
            )
            app.state.deep_agent = create_main_agent(checkpointer)

            yield

    finally:
        close_pool()


app = FastAPI(lifespan=lifespan)


@app.exception_handler(RateLimitError)
async def handle_rate_limit(request, exc):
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