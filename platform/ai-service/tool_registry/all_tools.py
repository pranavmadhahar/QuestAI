from questai_mcp_client.client import initialize_mcp

tools = []
named_tools = {}


async def load_tools():
    global tools, named_tools

    tools, named_tools = await initialize_mcp()