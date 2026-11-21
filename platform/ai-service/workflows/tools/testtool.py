"""Provide the main agent with a tool for initiating test sessions."""

import json
from uuid import uuid4

from langchain.tools import tool

@tool
async def test_tool(query: str) -> str:
    """Request a test session using the user's uploaded study materials."""

    return json.dumps({
        "action": "start_test",
        "session_id": str(uuid4()),
        "query": query,
    })

