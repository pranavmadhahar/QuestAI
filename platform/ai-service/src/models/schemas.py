
from typing import Any, Literal

from pydantic import BaseModel, Field


# Incoming request
class ChatRequest(BaseModel):
    query: str
    user_id: int | None = None


ContextOrigin = Literal[
    "uploaded_material",
    "web_research",
    "unavailable",
]

# Frontend renderer
ResponseType = Literal[
    "standard",
    "content",
    "test",
]

# Response or workflow lifecycle
ResponseStatus = Literal[
    "completed",
    "awaiting_answer",
    "incomplete_configuration",
    "insufficient_context",
    "evaluating",
    "error",
]


# Reusable references for research, YouTube, and documents
class SourceReference(BaseModel):
    title: str
    url: str
    description: str | None = None
    source_type: Literal[
        "web",
        "youtube",
        "document",
        "other",
    ] = "web"

class RecoveryMetadata(BaseModel):
    recovery_notice: str | None = None
    context_origin: ContextOrigin | None = None

# Standard conversational response
class StandardData(RecoveryMetadata):
    text: str
    missing_fields: list[str] = Field(default_factory=list)
    sources: list[SourceReference] = Field(default_factory=list)


# Structured content: notes, guides, reports, summaries
class ContentData(BaseModel):
    title: str
    format: Literal["markdown"] = "markdown"
    content: str
    sources: list[SourceReference] = Field(default_factory=list)


# Test question: never expose the correct answer here
class TestQuestion(BaseModel):
    text: str
    options: list[str] = Field(default_factory=list)

class TestQuestionData(RecoveryMetadata):
    question_number: int
    question_count: int | None = None
    question: TestQuestion


# Final test evaluation
class TestEvaluation(BaseModel):
    question: str
    user_answer: str
    correct_answer: str
    correct: bool
    feedback: str


class TestResultsData(BaseModel):
    evaluations: list[TestEvaluation]
    score: int
    question_count: int
    summary: str
    strengths: list[str] = Field(default_factory=list)
    areas_to_improve: list[str] = Field(default_factory=list)


# Common response returned by the AI service
class AIServiceResponse(BaseModel):
    type: ResponseType
    status: ResponseStatus
    conversation_id: str
    session_id: str | None = None
    data: (
        StandardData
        | ContentData
        | TestQuestionData
        | TestResultsData
    )
    metadata: dict[str, Any] = Field(default_factory=dict)












