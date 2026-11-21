"""Define conditional routing for test workflows."""

from workflows.state import TestState


def check_test_configuration(state: TestState):
    """Route to the test workflow when its configuration is complete."""

    if state.get("test_type") and state.get("question_count"):
        return "test"

    return "end"