import asyncio
from langchain_mcp_adapters.client import MultiServerMCPClient

from questai_mcp_client.config import SERVERS



async def initialize_mcp():
    print("1. Starting client")
    print("SERVERS:", SERVERS)

    client = MultiServerMCPClient(SERVERS)

    print("2. Client created")

    tools = await client.get_tools()

    print("3. Tools loaded")

    named_tools = {}

    print("Available tools:")
    
    for tool in tools:
        named_tools[tool.name] = tool

    # print (named_tools)

    return tools, named_tools


if __name__ == "__main__":
    asyncio.run(initialize_mcp())




