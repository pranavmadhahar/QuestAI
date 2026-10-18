
from workflows.state import TestState
from core.retrieval import retrieve_context


def retrieve_test_context(state: TestState):
    retrieved = retrieve_context(state["query"])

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
