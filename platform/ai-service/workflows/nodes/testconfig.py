
from dotenv import load_dotenv
load_dotenv()

from langchain_openai import ChatOpenAI
from pydantic import BaseModel
from typing import Literal

from workflows.state import TestState


class TestConfiguration(BaseModel):
    test_type: Literal["mcq", "open_ended"] | None
    question_count: int | None


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

config_llm = llm.with_structured_output(TestConfiguration)


def configure_test(state: TestState):
    response = config_llm.invoke(
        f"""
You are configuring a test for StudyQuest.

User request:
{state["query"]}

Determine whether the user has specified:

1. Test type:
   - mcq
   - open_ended

2. Number of questions.

If either is missing, return null for that field.

Do not guess missing information.
"""
    )

    updates = {}

    if response.test_type is not None:
        updates["test_type"] = response.test_type

    if response.question_count is not None:
        updates["question_count"] = response.question_count

    return updates
