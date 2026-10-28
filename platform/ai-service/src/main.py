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

from src.api import health, ai_service


import sys
import tool_registry.all_tools as all_tools


@asynccontextmanager
async def lifespan(app: FastAPI):
    print(
        "Tool registry imported before lifespan:",
        "tool_registry.tool_sets" in sys.modules,
    )

    await load_tools()

    print("Registry tools:", len(all_tools.tools))
    print(
        "tool_sets already imported:",
        "tool_registry.tool_sets" in sys.modules,
    )

    from tool_registry import tool_sets as sets

    print("Grouped tools:", {
        "github": len(sets.github_tools),
        "google_drive": len(sets.google_drive_tools),
        "tavily": len(sets.tavily_tools),
        "arxiv": len(sets.arxiv_tools),
        "fetch": len(sets.fetch_tools),
    })

    from workflows.nodes.main_agent import create_main_agent
    from workflows.graphs.test_graph import create_test_graph

    async with get_checkpointer() as checkpointer:
        await checkpointer.setup()

        app.state.test_graph = create_test_graph(
            checkpointer=checkpointer
        )
        app.state.deep_agent = create_main_agent(checkpointer)

        yield



# @asynccontextmanager
# async def lifespan(app: FastAPI):
#     await load_tools()

#     # Import only after MCP tools have been loaded.
#     from workflows.nodes.main_agent import create_main_agent
#     from workflows.graphs.test_graph import create_test_graph

#     async with get_checkpointer() as checkpointer:
#         await checkpointer.setup()

#         test_graph = create_test_graph(checkpointer=checkpointer)
#         deep_agent = create_main_agent(checkpointer)

#         app.state.deep_agent = deep_agent
#         app.state.test_graph = test_graph

#         yield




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
