
import json
from uuid import uuid4

from langchain.tools import tool

@tool
async def test_tool(query: str) -> str:
    """Request a mock test using the user's uploaded study materials."""

    return json.dumps({
        "action": "start_test",
        "session_id": str(uuid4()),
        "query": query,
    })

