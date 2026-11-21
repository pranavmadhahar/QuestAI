"""Generate a structured summary of the student's test performance."""

from pydantic import BaseModel

from workflows.llm import llm
from workflows.state import TestState


class TestSummary(BaseModel):
    """Represent the student's performance summary and feedback."""

    summary: str
    strengths: list[str]
    areas_to_improve: list[str]


summary_llm = llm.with_structured_output(TestSummary)


def generate_summary(state: TestState):
    """Summarise test performance and identify strengths and improvement areas."""

    total = len(state["questions"])
    score = state["score"]

    response = summary_llm.invoke(
        f"""
You are a study performance summarizer.

The student completed a {state["test_type"]} test.

Score:
{score}/{total}

Evaluation results:
{state["evaluations"]}

Provide:

1. A short overall summary.
2. The student's strengths.
3. Areas they should improve.

Keep the feedback useful and concise.
"""
    )

    return {
        "summary": response.summary,
        "strengths": response.strengths,
        "areas_to_improve": response.areas_to_improve
    }