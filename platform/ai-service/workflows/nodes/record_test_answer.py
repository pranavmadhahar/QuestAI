"""Record student answers through LangGraph interrupts."""

from langchain_core.messages import HumanMessage
from langgraph.types import interrupt
from workflows.state import TestState


def record_test_answer(state: TestState):
    """Wait for the student's answer and record it."""

    question_number = len(state.get("questions", []))
    question = state["questions"][-1]

    answer = interrupt({
        "type": "test_question",
        "question_number": question_number,
        "question": {
            "question": question.get("question", ""),
            "options": question.get("options", []),
        },
    })

    return {
        "messages": [
            HumanMessage(
                content=f"Answer to question {question_number}: {answer}"
            )
        ]
    }