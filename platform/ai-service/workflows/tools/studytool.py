
from langchain.tools import tool
from workflows.graphs.study_graph import create_study_graph

study_graph = create_study_graph()


@tool
def study_tool(query: str) -> dict:
    """Answer study questions using the user's uploaded study materials.
    If the materials don't provide adequate context, answer using
    general knowledge and clearly disclose that limitation.
    """
    result = study_graph.invoke({
        "query": query,
        "messages": [],
    })

    return {
        "answer": result.get("answer"),
        "sources": result.get("sources", []),
        "status": result.get("status"),
    }
