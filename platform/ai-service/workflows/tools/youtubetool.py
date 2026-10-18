
from langchain_core.messages import HumanMessage
from langchain_core.tools import tool
from workflows.graphs.youtube_graph import create_youtube_graph

youtube_graph = create_youtube_graph()


@tool
async def youtube_tool(query: str) -> str:
    """Search YouTube for relevant videos about a topic."""

    result = await youtube_graph.ainvoke({
        "query": query,
        "messages": [HumanMessage(content=query)],
    })

    return result["messages"][-1].content
