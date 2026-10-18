from dotenv import load_dotenv
load_dotenv()

from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

import sys
sys.path.append("..")

from workflows.state import TestState


class TestQuestion(BaseModel):
    question: str
    options: list[str]
    answer: str


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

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

Generate the next question.

If there are no previously generated questions, generate the first question.
Otherwise, generate the next question without repeating a previous question."""
    )
])


def generate_question(state: TestState):
    messages = test_prompt.format_messages(
        test_type=state["test_type"],
        context=state["context"],
        query=state["task"],
        questions=state["questions"]
    )

    response = test_llm.invoke(messages)

    return {
        "questions": state["questions"] + [response.model_dump()]
    }