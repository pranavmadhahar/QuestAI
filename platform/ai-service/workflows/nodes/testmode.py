"""Generate test questions from the user's resolved study context."""

import logging
from pydantic import BaseModel
from workflows.llm import llm
from langchain_core.messages import HumanMessage
from langchain_core.prompts import ChatPromptTemplate
from langgraph.runtime import Runtime

from src.services.moderation import moderate_content
from workflows.state import TestContext, TestState


logger = logging.getLogger(__name__)

MAX_QUESTION_ATTEMPTS = 3


class TestQuestion(BaseModel):
    """Represent a generated test question and its reference answer."""
    question: str
    options: list[str]
    answer: str

test_llm = llm.with_structured_output(TestQuestion)


test_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are a test question generator for StudyQuest.

Generate exactly one question using only the provided study context.

Test type:
{test_type}

Rules:

For MCQ:
- Generate exactly 4 options.
- Only one option must be correct.
- Put the correct option in `answer`.
- Make the incorrect options plausible.

For open-ended:
- Generate no options.
- Return an empty list for `options`.
- Put the expected/reference answer in `answer`.

The question should test understanding rather than simply copying
a sentence from the context.

Study context:
{context}
"""
    ),
    (
        "human",
        """Subject:
{query}

Previously generated questions:
{questions}

Generate the next question."""
    )
])


def is_valid_question(
    question: TestQuestion,
    test_type: str,
) -> bool:
    """Validate a generated question against the requested test type."""

    if not question.question.strip() or not question.answer.strip():
        return False

    if test_type == "mcq":
        return (
            len(question.options) == 4
            and all(option.strip() for option in question.options)
            and question.answer.strip() in [
                option.strip() for option in question.options
            ]
        )

    if test_type == "open_ended":
        return len(question.options) == 0

    return False


async def generate_question(
    state: TestState,
    runtime: Runtime[TestContext],
):
    """Generate and moderate a question before saving it."""

    questions = state.get("questions", [])

    messages = test_prompt.format_messages(
        test_type=state["test_type"],
        context=state["context"],
        query=state["query"],
        questions=questions,
    )

    for attempt in range(MAX_QUESTION_ATTEMPTS):
        response = await test_llm.ainvoke(messages)

        if not is_valid_question(response, state["test_type"]):
            messages.append(
                HumanMessage(
                    content=(
                        "Your previous generated question did not follow the required "
                        "test format. Generate a new question that strictly follows "
                        "the original instructions."
                    )
                )
            )
            continue

        moderation_text = "\n".join([
            response.question,
            *response.options,
            response.answer,
        ])

        decision = await moderate_content(
            client=runtime.context["moderation_client"],
            text=moderation_text,
        )

        if not decision.flagged:
            return {
                "questions": questions + [response.model_dump()]
            }

        logger.warning(
            "Generated test question flagged by moderation "
            "(attempt %s/%s): %s",
            attempt + 1,
            MAX_QUESTION_ATTEMPTS,
            decision.categories,
        )

        messages.append(
            HumanMessage(
                content=(
                    "The previous candidate did not pass content "
                    "moderation. Generate a different, appropriate "
                    "question that follows the original instructions."
                )
            )
        )

    raise RuntimeError(
        "Unable to generate a test question that passes moderation."
    )
