"""Retrieve test context from the user's resolved source files."""

from workflows.state import TestState
from core.retrieval import retrieve_context


def retrieve_test_context(state: TestState):
    """Retrieve relevant test context using the resolved file scope."""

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