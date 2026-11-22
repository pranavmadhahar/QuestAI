"""Define request and response schemas for the AI service API."""

from typing import Any, Literal

from pydantic import BaseModel, Field


# Incoming request
class ChatRequest(BaseModel):
    """Represent an incoming conversational request from the frontend."""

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
    """Represent a source referenced in an AI-generated response."""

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
    """Store metadata about context recovery and its origin."""

    recovery_notice: str | None = None
    context_origin: ContextOrigin | None = None

# Standard conversational response
class StandardData(RecoveryMetadata):
    """Represent a standard conversational response and its supporting sources."""

    text: str
    missing_fields: list[str] = Field(default_factory=list)
    sources: list[SourceReference] = Field(default_factory=list)


# Structured content: notes, guides, reports, summaries
class ContentData(BaseModel):
    """Represent structured content such as notes, guides, and reports."""

    title: str
    format: Literal["markdown"] = "markdown"
    content: str
    sources: list[SourceReference] = Field(default_factory=list)


# Test question: never expose the correct answer here
class TestQuestion(BaseModel):
    """Represent a test question without exposing its correct answer."""

    text: str
    options: list[str] = Field(default_factory=list)

class TestQuestionData(RecoveryMetadata):
    """Represent the current question in an interactive test session."""

    question_number: int
    question_count: int | None = None
    question: TestQuestion


# Final test evaluation
class TestEvaluation(BaseModel):
    """Represent the evaluation of a submitted test answer."""

    question: str
    user_answer: str
    correct_answer: str
    correct: bool
    feedback: str


class TestResultsData(RecoveryMetadata):
    """Represent the final results and summary of a test session."""

    evaluations: list[TestEvaluation]
    score: int
    question_count: int
    summary: str
    strengths: list[str] = Field(default_factory=list)
    areas_to_improve: list[str] = Field(default_factory=list)


# Common response returned by the AI service
class AIServiceResponse(BaseModel):
    """Define the common response structure returned by the AI service."""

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












