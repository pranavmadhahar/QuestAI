
from typing import TypedDict

class StudyState(TypedDict):
    query: str
    history: list
    context: list[str]
    answer: str
    sources: list

class TestState(TypedDict):
    query: str
    history: list
    context: list[str]
    question: str
