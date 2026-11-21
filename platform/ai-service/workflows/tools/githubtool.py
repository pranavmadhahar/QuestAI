"""Expose the GitHub MCP workflow as a tool for the main agent."""

from langchain_core.messages import HumanMessage
from langchain_core.tools import tool
from workflows.graphs.github_graph import create_github_graph

github_graph = create_github_graph()


@tool
async def github_tool(query: str) -> str:
    """Search GitHub for repositories relevant to the user's query."""

    result = await github_graph.ainvoke({
        "query": query,
        "messages": [HumanMessage(content=query)],
    })

    return result["messages"][-1].content
