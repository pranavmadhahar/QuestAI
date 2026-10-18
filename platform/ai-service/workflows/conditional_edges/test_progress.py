
from workflows.state import TestState


def test_progress(state: TestState) -> str:
    """Continue the test or move to evaluation."""

    questions = state.get("questions", [])
    question_count = state.get("question_count", 0)

    if len(questions) < question_count:
        return "test"

    return "evaluate_answers"
