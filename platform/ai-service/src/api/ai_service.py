from fastapi import APIRouter, Request
from pydantic import BaseModel
from langgraph.types import Command

from workflows.nodes.main_agent import invoke_deep_agent
from src.models.schema import ChatRequest

router = APIRouter()


@router.post("/chat/{conversation_id}")
async def chat(req: ChatRequest, request: Request):
    deep_agent = request.app.state.deep_agent

    response = await invoke_deep_agent(
        deep_agent=deep_agent,
        query=req.query,
        thread_id=conversation_id,
    )

    tool_result = response.get("tool_result")

    if tool_result and tool_result.get("action") == "start_test":

        return tool_result


    return {"response": response["response"]}


class TestAnswerRequest(BaseModel):
    answer: str


@router.post("/test/{session_id}/answer")
async def submit_test_answer(
    session_id: str,
    req: TestAnswerRequest,
    request: Request,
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
        return {
            "session_id": session_id,
            "status": "awaiting_answer",
            "interrupt": interrupts[0].value,
        }

    return {
        "session_id": session_id,
        "status": result.get("status", "completed"),
        "questions": result.get("questions", []),
    }