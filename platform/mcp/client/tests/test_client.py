import asyncio
from unittest import result

from questai_mcp_client.client import initialize_mcp


async def main():
    tools, named_tools = await initialize_mcp()

    # print("Available tools:")

    for tool_name in named_tools:
        print(tool_name)

   
    # result = await named_tools["get_file_contents"].ainvoke({
    #     "owner": "fastapi",
    #     "repo": "fastapi",
    #     "path": "README.md"
    # })

    # print(result)

  



if __name__ == "__main__":
    asyncio.run(main())