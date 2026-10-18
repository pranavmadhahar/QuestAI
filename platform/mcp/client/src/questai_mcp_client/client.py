import asyncio
from langchain_mcp_adapters.client import MultiServerMCPClient

from questai_mcp_client.config import SERVERS



async def initialize_mcp():

    client = MultiServerMCPClient(
    SERVERS,
    tool_name_prefix=True
    )

    tools = await client.get_tools()

    named_tools = {}
    
    for tool in tools:
        named_tools[tool.name] = tool
        print(tool.name)

    return tools, named_tools


if __name__ == "__main__":
    asyncio.run(initialize_mcp())




