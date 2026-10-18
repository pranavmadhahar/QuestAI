from typing import TypedDict, Literal, Annotated, NotRequired, NewType
from langgraph.graph.message import add_messages
from langchain_core.messages import BaseMessage



class StudyState(TypedDict):
    query: str
    messages: Annotated[list[BaseMessage], add_messages]
    context: NotRequired[list[str]]
    answer: NotRequired[str | None]
    sources: NotRequired[list]
    status: NotRequired[
        Literal["context_found", "insufficient_context", "answered"]
    ]


class TestState(TypedDict):
    query: str
    messages: Annotated[list[BaseMessage], add_messages]
    question_count: NotRequired[int]
    test_type: NotRequired[Literal["mcq", "open_ended"]]

    context: NotRequired[list[str]]
    status: NotRequired[
        Literal["context_found", "insufficient_context", "incomplete_configuration"]
    ]
    
    questions: NotRequired[list]
    evaluations: NotRequired[list]
    score: NotRequired[int]
    summary: NotRequired[str]
    strengths: NotRequired[list[str]]
    areas_to_improve: NotRequired[list[str]]
    

class MCPState(TypedDict):
    query: str
    messages: Annotated[list[BaseMessage], add_messages]
   
    