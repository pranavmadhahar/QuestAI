from fastapi import APIRouter, Request
from pydantic import BaseModel
from langgraph.types import Command

from workflows.nodes.main_agent import invoke_deep_agent
from src.models.schemas import ChatRequest

from models.schemas import (
    AIServiceResponse,
    StandardData,
    TestQuestion,
    TestQuestionData,
    TestResultsData,
)

router = APIRouter()

class TestAnswerRequest(BaseModel):
    answer: str


@router.post("/chat/{conversation_id}", response_model=AIServiceResponse)
async def chat(
    req: ChatRequest,
    request: Request,
    conversation_id: str,
):
    deep_agent = request.app.state.deep_agent
    test_graph = request.app.state.test_graph

    response = await invoke_deep_agent(
        deep_agent=deep_agent,
        query=req.query,
        thread_id=conversation_id,
    )

    tool_result = response.get("tool_result")

    # Normal conversational response
    if not (
        tool_result
        and tool_result.get("action") == "start_test"
    ):
        return AIServiceResponse(
            type="standard",
            status="completed",
            conversation_id=conversation_id,
            data=StandardData(
                text=response["response"],
            ),
        )

    session_id = tool_result["session_id"]


    result = await test_graph.ainvoke(
        {
            "query": tool_result["query"],
            "messages": [],
        },

        config={
            "configurable": {
                "thread_id": session_id,
            }
        },
    )

    # The graph is waiting for the user's answer
    interrupts = result.get("__interrupt__", [])

    if interrupts:
        payload = interrupts[0].value
        question = payload["question"]

        return AIServiceResponse(
            type="test",
            status="awaiting_answer",
            conversation_id=conversation_id,
            session_id=session_id,
            data=TestQuestionData(
                question_number=payload["question_number"],
                question_count=(
                    result.get("question_count")
                ),
                question=TestQuestion(
                    text=question.get(
                        "text",
                        question.get("question", ""),
                    ),
                    options=question.get("options", []),
                ),
            ),
        )

    # The graph needs more configuration
    status = result.get("status", "completed")

    if status == "incomplete_configuration":
        return AIServiceResponse(
            type="standard",
            status="incomplete_configuration",
            conversation_id=conversation_id,
            session_id=session_id,
            data=StandardData(
                text=response["response"],
                missing_fields=result.get("missing_fields", []),
            ),
        )

    # The uploaded material is insufficient
    if status == "insufficient_context":
        return AIServiceResponse(
            type="standard",
            status="insufficient_context",
            conversation_id=conversation_id,
            session_id=session_id,
            data=StandardData(
                text=response["response"],
            ),
        )

    raise RuntimeError(
    f"Unhandled Test Graph outcome: {result.get('status')}"
)


@router.post(
    "/test/{session_id}/answer",
    response_model=AIServiceResponse,
)
async def submit_test_answer(
    session_id: str,
    req: TestAnswerRequest,
    request: Request,
    conversation_id: str,
):
    test_graph = request.app.state.test_graph

    result = await test_graph.ainvoke(
        Command(resume=req.answer),
        config={
            "configurable": {
                "thread_id": session_id,
            }
        },
    )

    interrupts = result.get("__interrupt__", [])

    if interrupts:
        payload = interrupts[0].value
        question = payload["question"]

        return AIServiceResponse(
            type="test",
            status="awaiting_answer",
            conversation_id=conversation_id,
            session_id=session_id,
            data=TestQuestionData(
                question_number=payload["question_number"],
                question_count=result.get("question_count"),
                question=TestQuestion(
                    text=question.get(
                        "text",
                        question.get("question", ""),
                    ),
                    options=question.get("options", []),
                ),
            ),
        )

    return AIServiceResponse(
        type="test",
        status="completed",
        conversation_id=conversation_id,
        session_id=session_id,
        data=TestResultsData(
            evaluations=result["evaluations"],
            score=result["score"],
            question_count=result["question_count"],
            summary=result["summary"],
            strengths=result.get("strengths", []),
            areas_to_improve=result.get("areas_to_improve", []),
        ),
    )