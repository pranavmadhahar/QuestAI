"""Initialize MCP connections and expose their available tools."""

import asyncio
from langchain_mcp_adapters.client import MultiServerMCPClient

from questai_mcp_client.config import SERVERS



async def initialize_mcp():
    """Discover tools from configured MCP servers and return organized tool collections."""

    client = MultiServerMCPClient(
    SERVERS,
    tool_name_prefix=True
    )

    tools = await client.get_tools()

    # Build a lookup dictionary for accessing tools by their names.
    named_tools = {}
    
    for tool in tools:
        named_tools[tool.name] = tool
        print(tool.name)

    return tools, named_tools


if __name__ == "__main__":
    asyncio.run(initialize_mcp())




