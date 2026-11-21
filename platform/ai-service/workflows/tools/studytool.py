"""Expose the study workflow as a tool for the main agent."""

from langchain.tools import tool, ToolRuntime

from workflows.graphs.study_graph import create_study_graph
from workflows.runtime_context import StudyQuestContext


study_graph = create_study_graph()


@tool
def study_tool(
    query: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Answer study questions using the user's uploaded study materials.
    If the materials don't provide adequate context, answer using
    general knowledge and clearly disclose that limitation.
    """
    result = study_graph.invoke({
        "query": query,
        "messages": [],
        "user_id": runtime.context.user_id,
    })

    return {
        "answer": result.get("answer"),
        "sources": result.get("sources", []),
        "status": result.get("status"),
    }