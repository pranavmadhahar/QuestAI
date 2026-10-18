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

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from tool_registry.all_tools import load_tools
from core.checkpointer import get_checkpointer
from workflows.nodes.main_agent import create_main_agent
from workflows.graphs.test_graph import create_test_graph
from src.api import health, ai_service



@asynccontextmanager
async def lifespan(app: FastAPI):
    await load_tools()

    async with get_checkpointer() as checkpointer:
        await checkpointer.setup()

        test_graph = create_test_graph(checkpointer=checkpointer)

        deep_agent = create_main_agent(checkpointer)
      
        app.state.deep_agent = deep_agent

        app.state.test_graph = test_graph


        yield




app = FastAPI(lifespan=lifespan)


app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(health.router)

app.include_router(
    ai_service.router,
    prefix="/ai-service",
    tags=["ai-service"],
)
