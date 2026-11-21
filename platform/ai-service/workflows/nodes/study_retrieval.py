"""Retrieve study context from the user's resolved source files."""

from core.retrieval import retrieve_context
from workflows.state import StudyState


def retrieve_study_context(state: StudyState):
    """Retrieve relevant study context using the resolved file scope."""

    retrieved = retrieve_context(
        state["query"],
        allowed_file_ids=state.get("allowed_file_ids", []),
    )

    if not retrieved["context"]:
        return {
            "context": [],
            "sources": [],
            "status": "insufficient_context",
        }

    return {
        "context": retrieved["context"],
        "sources": retrieved["sources"],
        "status": "context_found",
    }