
from langchain_core.messages import HumanMessage
from langchain_core.tools import tool
from workflows.graphs.googledrive_graph import create_googledrive_graph

googledrive_graph = create_googledrive_graph()


@tool
async def googledrive_tool(query: str) -> str:
    """Search github for relevant repos."""

    result = await googledrive_graph.ainvoke({
        "query": query,
        "messages": [HumanMessage(content=query)],
    })

    return result["messages"][-1].content
