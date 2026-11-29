"""Expose the YouTube MCP workflow as a tool for the main agent."""

from langchain_core.messages import HumanMessage
from langchain_core.tools import tool
from workflows.graphs.youtube_graph import create_youtube_graph


# Initialize the YouTube research graph.
youtube_graph = create_youtube_graph()


@tool
async def youtube_tool(query: str) -> str:
    """Search YouTube for videos relevant to the user's query."""

    result = await youtube_graph.ainvoke({
        "query": query,
        "messages": [HumanMessage(content=query)],
    })

    return result["messages"][-1].content
