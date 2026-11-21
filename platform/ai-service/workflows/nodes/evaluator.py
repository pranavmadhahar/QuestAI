"""Evaluate completed tests and structure the results."""

from pydantic import BaseModel, ConfigDict

from workflows.llm import llm
from workflows.state import TestState


class EvaluationItem(BaseModel):
    """Represent the evaluation result for an individual question."""

    model_config = ConfigDict(extra="forbid")

    question: str
    user_answer: str
    correct_answer: str
    correct: bool
    feedback: str


class AnswerEvaluation(BaseModel):
    """Represent the complete test evaluation and total score."""

    model_config = ConfigDict(extra="forbid")

    evaluations: list[EvaluationItem]
    score: int


evaluator_llm = llm.with_structured_output(AnswerEvaluation)


def evaluate_answers(state: TestState):
    """Evaluate the student's answers and return structured results."""

    response = evaluator_llm.invoke(
        f"""
You are evaluating a student's completed test.

Test type:
{state["test_type"]}

Questions and reference answers:
{state["questions"]}

Conversation history:
{state["messages"]}

Evaluate every question that was asked.

For each question, provide:
- question
- user_answer
- correct_answer
- correct
- feedback

Then calculate the total score.

For MCQ:
- Compare the user's selected option with the correct answer.

For open-ended:
- Judge whether the user's answer correctly addresses
  the question using the reference answer as guidance.

Return the evaluations and total score.
"""
    )

    return {
        "evaluations": [
            evaluation.model_dump()
            for evaluation in response.evaluations
        ],
        "score": response.score,
    }