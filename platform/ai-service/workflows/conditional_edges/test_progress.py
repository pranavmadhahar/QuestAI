"""Define conditional routing for test progress."""

from workflows.state import TestState


def test_progress(state: TestState) -> str:
    """Continue generating questions or move to answer evaluation."""

    questions = state.get("questions", [])
    question_count = state.get("question_count", 0)

    if len(questions) < question_count:
        return "test"

    return "evaluate_answers"