"""Report when insufficient study context is available for test generation."""

from workflows.state import TestState


def report_insufficient_context(state: TestState):
    """Set the workflow status to indicate insufficient context."""

    return {
        "status": "insufficient_context",
    }