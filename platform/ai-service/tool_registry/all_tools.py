"""Load and expose the MCP tools used by the AI service."""

from questai_mcp_client.client import initialize_mcp

# Store the initialized MCP tools for reuse across agent workflows.
tools = []
named_tools = {}


async def load_tools():
    """Initialize MCP connections and populate the shared tool collections."""

    global tools, named_tools

    tools, named_tools = await initialize_mcp()