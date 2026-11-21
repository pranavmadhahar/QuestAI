"""Identify missing configuration fields for test generation."""

from workflows.state import TestState


def request_test_configuration(state: TestState):
    """Identify missing test settings and update the workflow status."""

    missing_fields = []

    if not state.get("test_type"):
        missing_fields.append("test_type")

    if not state.get("question_count"):
        missing_fields.append("question_count")

    return {
        "status": "incomplete_configuration",
        "missing_fields": missing_fields,
    }