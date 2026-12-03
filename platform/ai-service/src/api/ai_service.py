"""Expose AI chat, streaming, and test-session API endpoints."""

import json
import logging

from fastapi import (
    APIRouter,
    Request,
    Depends,
    Header,
    HTTPException,
)
from fastapi.responses import StreamingResponse
from langgraph.types import Command
from pydantic import BaseModel

from src.services.moderation import moderate_content

from src.models.schemas import (
    AIServiceResponse,
    StandardData,
    ContentData,
    SourceReference,
    TestQuestion,
    TestQuestionData,
    TestResultsData,
    ChatRequest,
)

from .oauth_routes import require_internal_service

logger = logging.getLogger(__name__)

router = APIRouter()


class TestAnswerRequest(BaseModel):
    """Represent a student's submitted answer to a test question."""

    answer: str


async def moderate_input(
    request: Request,
    text: str,
) -> None:
    """Check user input before executing an AI workflow."""

    try:
        decision = await moderate_content(
            client=request.app.state.moderation_client,
            text=text,
        )

    except Exception as exc:
        logger.exception("Input moderation failed")

        raise HTTPException(
            status_code=503,
            detail=(
                "Content moderation is temporarily unavailable. "
                "Please try again later."
            ),
        ) from exc

    if decision.flagged:
        logger.warning(
            "Input moderation flagged content: %s",
            decision.categories,
        )

        raise HTTPException(
            status_code=400,
            detail=(
                "I can't help with that request. "
                "Please rephrase it."
            ),
            headers={
                "X-Error-Code": "CONTENT_POLICY_VIOLATION",
            },
        )



def extract_response_text(response: AIServiceResponse) -> str:
    """Extract all user-visible text from a structured AI response."""

    data = response.data
    parts: list[str] = []

    if isinstance(data, StandardData):
        parts.extend([
            data.text,
            data.recovery_notice or "",
            *data.missing_fields,
        ])

        for source in data.sources:
            parts.extend([
                source.title,
                source.url,
                source.description or "",
            ])

    elif isinstance(data, ContentData):
        parts.extend([
            data.title,
            data.content,
        ])

        for source in data.sources:
            parts.extend([
                source.title,
                source.url,
                source.description or "",
            ])

    elif isinstance(data, TestQuestionData):
        parts.extend([
            data.recovery_notice or "",
            data.question.text,
            *data.question.options,
        ])

    elif isinstance(data, TestResultsData):
        for evaluation in data.evaluations:
            parts.extend([
                evaluation.question,
                evaluation.user_answer,
                evaluation.correct_answer,
                evaluation.feedback,
            ])

        parts.extend([
            data.summary,
            *data.strengths,
            *data.areas_to_improve,
        ])

    return "\n".join(part for part in parts if part.strip())



async def moderate_response(
    request: Request,
    response: AIServiceResponse,
) -> tuple[AIServiceResponse, bool]:
    """Moderate a complete AI response before returning it."""

    try:
        decision = await moderate_content(
            client=request.app.state.moderation_client,
            text=extract_response_text(response),
        )

    except Exception:
        logger.exception("Output moderation failed")

        return (
            AIServiceResponse(
                type="standard",
                status="error",
                conversation_id=response.conversation_id,
                data=StandardData(
                    text=(
                        "I couldn't safely process the response. "
                        "Please try again."
                    )
                ),
            ),
            False,
        )

    if decision.flagged:
        logger.warning(
            "Output moderation flagged content: %s",
            decision.categories,
        )

        return (
            AIServiceResponse(
                type="standard",
                status="error",
                conversation_id=response.conversation_id,
                data=StandardData(
                    text=(
                        "I couldn't provide that response. "
                        "Please try a different request."
                    )
                ),
            ),
            False,
        )

    return response, True



@router.post(
    "/chat/{conversation_id}",
    response_model=AIServiceResponse,
)
async def chat(
    req: ChatRequest,
    request: Request,
    conversation_id: str,
):
    """Process a chat request and orchestrate normal or test responses."""

    from workflows.nodes.main_agent import invoke_deep_agent

    await moderate_input(request, req.query)

    deep_agent = request.app.state.deep_agent

    async def finalize_response(
        response: AIServiceResponse,
    ) -> AIServiceResponse:
        """Moderate the response before returning it."""

        moderated, _ = await moderate_response(request, response)
        return moderated

    # Step 1: Ask the Main Agent to handle the user's request.
    response = await invoke_deep_agent(
        deep_agent=deep_agent,
        query=req.query,
        thread_id=conversation_id,
        user_id=req.user_id,
    )

    tool_result = response.get("tool_result")

    # Step 2: Handle normal Main Agent responses.
    # Test execution remains the responsibility of FastAPI.
    if not (
        tool_result
        and tool_result.get("action") == "start_test"
    ):
        main_response = response["response"]

        sources = [
            SourceReference.model_validate(source)
            for source in main_response.get("sources", [])
        ]

        if main_response["type"] == "content":
            return await finalize_response(
                AIServiceResponse(
                    type="content",
                    status="completed",
                    conversation_id=conversation_id,
                    data=ContentData(
                        title=main_response["title"],
                        format="markdown",
                        content=main_response["content"],
                        sources=sources,
                    ),
                )
            )

        if main_response["type"] == "standard":
            return await finalize_response(
                AIServiceResponse(
                    type="standard",
                    status="completed",
                    conversation_id=conversation_id,
                    data=StandardData(
                        text=main_response["text"],
                        sources=sources,
                    ),
            )
            )

        raise ValueError(
            f"Unsupported Main Agent response type: "
            f"{main_response['type']}"
        )

    # Step 3: Start the Test Graph using its persistent session ID.
    session_id = tool_result["session_id"]

    test_graph = request.app.state.test_graph

    result = await test_graph.ainvoke(
        {
            "query": tool_result["query"],
            "messages": [],
            "user_id": req.user_id,
        },
        config={
            "configurable": {
                "thread_id": session_id,
            }
        },
        context={
            "moderation_client": request.app.state.moderation_client,
        },
    )

    # Step 4: Read recovery metadata AFTER the graph returns.
    recovery_notice = result.get("recovery_notice")
    context_origin = result.get("context_origin")

    logger.info("Test graph status: %s", result.get("status"))
    logger.info("Test graph recovery notice: %s", recovery_notice)
    logger.info("Test graph context origin: %s", context_origin)

    # Step 5: Return the first question if the graph interrupted
    # to wait for the user's answer.
    interrupts = result.get("__interrupt__", [])

    if interrupts:
        payload = interrupts[0].value
        question = payload["question"]

        return await finalize_response(
            AIServiceResponse(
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
                    recovery_notice=recovery_notice,
                    context_origin=context_origin,
                ),
            )
        )

    # Step 6: Handle configuration or context failures.
    status = result.get("status", "completed")

    main_response = response["response"]

    if main_response["type"] == "standard":
        message = main_response["text"]
    else:
        message = (
            f'{main_response["title"]}\n\n'
            f'{main_response["content"]}'
        )

    if status == "incomplete_configuration":
        return await finalize_response(
            AIServiceResponse(
                type="standard",
                status="incomplete_configuration",
                conversation_id=conversation_id,
                session_id=session_id,
                data=StandardData(
                    text=message,
                    missing_fields=result.get("missing_fields", []),
                    recovery_notice=recovery_notice,
                    context_origin=context_origin,
                ),
            )
        )

    if status == "insufficient_context":
        return await finalize_response(
            AIServiceResponse(
                    type="standard",
                    status="insufficient_context",
                    conversation_id=conversation_id,
                    session_id=session_id,
                    data=StandardData(
                        text=(
                            recovery_notice
                            or (
                                "I couldn't find enough relevant study "
                                "material or research to create this test."
                            )
                        ),
                        recovery_notice=recovery_notice,
                        context_origin=context_origin or "unavailable",
                    ),
            )
        )

    raise RuntimeError(
        f"Unhandled Test Graph outcome: {status}"
    )



def sse_event(event: str, data: dict) -> str:
    """Format one Server-Sent Event."""
    return (
        f"event: {event}\n"
        f"data: {json.dumps(data, ensure_ascii=False)}\n\n"
    )


@router.post("/chat/{conversation_id}/stream")
async def chat_stream(
    req: ChatRequest,
    request: Request,
    conversation_id: str,
):
    """Stream Main Agent responses and handle test workflow execution."""

    from workflows.nodes.main_agent import stream_deep_agent

    deep_agent = request.app.state.deep_agent

    async def generate():
        try:
            yield sse_event(
                "start",
                {"conversation_id": conversation_id},
            )
            async for item in stream_deep_agent(
                deep_agent=deep_agent,
                query=req.query,
                thread_id=conversation_id,
                user_id=req.user_id,
            ):
                if item["event"] == "delta":
                    yield sse_event("delta", item["data"])
                    continue

                if item["event"] != "complete":
                    continue

                main_response = item["data"]["response"]
                tool_result = item["data"]["tool_result"]

                download_action = item["data"].get("download_action")

                # Normal conversational answer or content artifact.
                if not (
                    tool_result
                    and tool_result.get("action") == "start_test"
                ):
                    sources = [
                        SourceReference.model_validate(source)
                        for source in main_response.get("sources", [])
                    ]

                    if main_response["type"] == "content":
                        final_response = AIServiceResponse(
                            type="content",
                            status="completed",
                            conversation_id=conversation_id,
                            data=ContentData(
                                title=main_response["title"],
                                format="markdown",
                                content=main_response["content"],
                                sources=sources,
                            ),
                        )
                    elif main_response["type"] == "standard":
                        final_response = AIServiceResponse(
                            type="standard",
                            status="completed",
                            conversation_id=conversation_id,
                            data=StandardData(
                                text=main_response["text"],
                                sources=sources,
                            ),
                        )
                    else:
                        raise ValueError(
                            "Unsupported Main Agent response type."
                        )

                    moderated_response, approved = await moderate_response(
                        request,
                        final_response,
                    )

                    complete_data = moderated_response.model_dump(
                        mode="json"
                    )

                    if approved and download_action:
                        complete_data["download_action"] = download_action

                    yield sse_event("complete", complete_data)
                    return

                # A test was requested: continue through the existing
                # Test Graph instead of returning a normal chat response.
                session_id = tool_result["session_id"]

                test_graph = request.app.state.test_graph

                result = await test_graph.ainvoke(
                    {
                        "query": tool_result["query"],
                        "messages": [],
                        "user_id": req.user_id,
                    },
                    config={
                        "configurable": {"thread_id": session_id}
                    },
                    context={
                        "moderation_client": request.app.state.moderation_client,
                    },
                )

                recovery_notice = result.get("recovery_notice")
                context_origin = result.get("context_origin")
                interrupts = result.get("__interrupt__", [])

                if interrupts:
                    payload = interrupts[0].value
                    question = payload["question"]

                    final_response = AIServiceResponse(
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
                            recovery_notice=recovery_notice,
                            context_origin=context_origin,
                        ),
                    )

                else:
                    status = result.get("status", "completed")

                    if status == "incomplete_configuration":
                        message = (
                            main_response.get("text")
                            or main_response.get("content")
                            or "Please provide the missing test configuration."
                        )

                        final_response = AIServiceResponse(
                            type="standard",
                            status="incomplete_configuration",
                            conversation_id=conversation_id,
                            session_id=session_id,
                            data=StandardData(
                                text=message,
                                missing_fields=result.get(
                                    "missing_fields", []
                                ),
                                recovery_notice=recovery_notice,
                                context_origin=context_origin,
                            ),
                        )

                    elif status == "insufficient_context":
                        final_response = AIServiceResponse(
                            type="standard",
                            status="insufficient_context",
                            conversation_id=conversation_id,
                            session_id=session_id,
                            data=StandardData(
                                text=(
                                    recovery_notice
                                    or "I couldn't find enough relevant "
                                    "study material to create this test."
                                ),
                                recovery_notice=recovery_notice,
                                context_origin=(
                                    context_origin or "unavailable"
                                ),
                            ),
                        )

                    else:
                        raise RuntimeError(
                            f"Unhandled Test Graph outcome: {status}"
                        )

                moderated_response, _ = await moderate_response(
                    request,
                    final_response,
                )

                yield sse_event(
                    "complete",
                    moderated_response.model_dump(mode="json"),
                )
                return

        except Exception:
            logger.exception("AI chat streaming failed")
            yield sse_event(
                "error",
                {"message": "The request could not be completed."},
            )

    await moderate_input(request, req.query)

    return StreamingResponse(
        generate(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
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
    user_id: int = Header(alias="x-user-id"),
    _: None = Depends(require_internal_service),
):
    """Validate test ownership and resume the test workflow with an answer."""

    if user_id <= 0:
        raise HTTPException(
            status_code=400,
            detail="Invalid user ID.",
        )

    config = {
        "configurable": {
            "thread_id": session_id,
        }
    }

    test_graph = request.app.state.test_graph
    # Retrieve the existing test checkpoint.
    snapshot = await test_graph.aget_state(config)

    if not snapshot.values:
        raise HTTPException(
            status_code=404,
            detail="Test session not found.",
        )

    # Verify that the authenticated user owns this test.
    if snapshot.values.get("user_id") != user_id:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to access this test.",
        )

    # Verify that the graph is waiting for an answer.
    has_pending_interrupt = any(
        task.interrupts
        for task in snapshot.tasks
    )

    if not has_pending_interrupt:
        raise HTTPException(
            status_code=409,
            detail="Test is not waiting for an answer.",
        )

    await moderate_input(request, req.answer)

    async def finalize_response(
        response: AIServiceResponse,
    ) -> AIServiceResponse:
        """Moderate the response before returning it."""

        moderated, _ = await moderate_response(request, response)
        return moderated

    # Resume only after all validation checks pass.
    result = await test_graph.ainvoke(
        Command(resume=req.answer),
        config=config,
        context={
            "moderation_client": request.app.state.moderation_client,
        },
    )

    # Keep your existing response-building logic below.
    recovery_notice = result.get("recovery_notice")
    context_origin = result.get("context_origin")

    interrupts = result.get("__interrupt__", [])

    if interrupts:
        payload = interrupts[0].value
        question = payload["question"]

        return await finalize_response(
            AIServiceResponse(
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
                    recovery_notice=recovery_notice,
                    context_origin=context_origin,
                ),
            )
        )

    return await finalize_response(
        AIServiceResponse(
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
                recovery_notice=recovery_notice,
                context_origin=context_origin,
            ),
        )
    )