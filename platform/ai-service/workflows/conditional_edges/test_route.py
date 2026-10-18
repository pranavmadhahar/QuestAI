from workflows.state import TestState

def test_route(state: TestState):
    if state["status"] == "insufficient_context":
        return "end"
    return "testconfig"
