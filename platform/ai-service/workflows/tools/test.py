# import asyncio
# from langchain_core.messages import HumanMessage
# from workflows.graphs.youtube_graph import create_youtube_graph

# async def main():
#     youtube_graph = create_youtube_graph()

#     query = (
#         "List the top 3 YouTube videos about Model Context Protocol "
#         "that have transcripts available."
#     )

#     result = await youtube_graph.ainvoke({
#         "query": query,
#         "messages": [HumanMessage(content=query)],
#     })

#     for message in result["messages"]:
#         print(f"\n{type(message).__name__}:")
#         print(message.content)

# asyncio.run(main())


import asyncio
from tool_registry.tool_sets import youtube_tools

# async def main():
#     for tool in youtube_tools:
#         print(f"\nTool: {tool.name}")
#         print(f"Description: {tool.description}")
#         print(f"Schema: {tool.args_schema}")

#     # We'll invoke the search tool after identifying its name and schema.




async def main():
    print("youtube_tools:", repr(youtube_tools))
    print("type:", type(youtube_tools))
    print("count:", len(youtube_tools))

asyncio.run(main())
print("done")


