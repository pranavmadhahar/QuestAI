"""Define conditional routing for test workflow execution."""

from workflows.state import TestState


def test_route(state: TestState):
    """End the workflow or proceed to test configuration."""

    if state["status"] == "insufficient_context":
        return "end"

    return "testconfig"


def source_route(state: TestState):
    """Route retrieval results to the context retrieval node."""

    # Retrieval determines whether usable uploaded context exists.
    # Recovery happens later, after configuration has also been checked.
    return "retrieve_context"


def recovery_route(state: TestState):
    """Resume test generation when context and configuration are available."""

    if (
        state.get("status") == "context_found"
        and state.get("context")
        and state.get("test_type")
        and state.get("question_count")
    ):
        return "test"

    return "end"