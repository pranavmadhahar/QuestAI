from workflows.state import TestState

def test_route(state: TestState):
    if state["status"] == "insufficient_context":
        return "end"
    return "testconfig"

def source_route(state: TestState):
    # Retrieval determines whether usable uploaded context exists.
    # Recovery happens later, after configuration has also been checked.
    return "retrieve_context"


def recovery_route(state: TestState):
    if (
        state.get("status") == "context_found"
        and state.get("context")
        and state.get("test_type")
        and state.get("question_count")
    ):
        return "test"

    return "end"

