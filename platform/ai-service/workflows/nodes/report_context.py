
from workflows.state import TestState

def report_insufficient_context(state: TestState):
    return {
        "status": "insufficient_context",
    }
