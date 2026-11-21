"""Define the LangGraph workflow for study interactions."""

from langgraph.graph import StateGraph, END

from workflows.state import StudyState
from workflows.nodes.resolve_study_sources import resolve_study_sources
from workflows.nodes.study_retrieval import retrieve_study_context
from workflows.nodes.studymode import generate_answer


def study_source_route(state: StudyState):
    """Choose retrieval or direct answer generation based on available sources."""

    if state.get("allowed_file_ids"):
        return "retrieve_context"

    return "generate_answer"


def create_study_graph():
    """Create and compile the study workflow."""

    workflow = StateGraph(StudyState)

    workflow.add_node("resolve_sources", resolve_study_sources)
    workflow.add_node("retrieve_context", retrieve_study_context)
    workflow.add_node("study", generate_answer)

    workflow.set_entry_point("resolve_sources")

    workflow.add_conditional_edges(
        "resolve_sources",
        study_source_route,
        {
            "retrieve_context": "retrieve_context",
            "generate_answer": "study",
        },
    )

    workflow.add_edge("retrieve_context", "study")
    workflow.add_edge("study", END)

    return workflow.compile()