
from workflows.state import TestState

def check_test_configuration(state: TestState):
    if state.get("test_type") and state.get("question_count"):
        return "test"

    return "end"

