import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock
import pytest

from fastapi import HTTPException
from starlette.requests import Request

from src.api.ai_service import moderate_input

from src.api.ai_service import moderate_input, moderate_response
from src.models.schemas import AIServiceResponse, StandardData

from src.services.moderation import (
    ModerationDecision,
    moderate_content,
)




def test_empty_text_skips_moderation_api():
    client = SimpleNamespace(
        moderations=SimpleNamespace(
            create=AsyncMock()
        )
    )

    decision = asyncio.run(
        moderate_content(client, "   ")
    )

    assert decision == ModerationDecision(
        flagged=False,
        categories={},
        category_scores={},
    )

    client.moderations.create.assert_not_awaited()


def test_moderation_response_is_mapped_correctly():
    result = SimpleNamespace(
        flagged=True,
        categories=SimpleNamespace(
            model_dump=lambda: {"violence": True}
        ),
        category_scores=SimpleNamespace(
            model_dump=lambda: {"violence": 0.95}
        ),
    )

    client = SimpleNamespace(
        moderations=SimpleNamespace(
            create=AsyncMock(
                return_value=SimpleNamespace(
                    results=[result]
                )
            )
        )
    )

    decision = asyncio.run(
        moderate_content(client, "Some text to moderate")
    )

    assert decision == ModerationDecision(
        flagged=True,
        categories={"violence": True},
        category_scores={"violence": 0.95},
    )

    client.moderations.create.assert_awaited_once_with(
        model="omni-moderation-latest",
        input="Some text to moderate",
    )


def test_empty_api_results_raise_runtime_error():
    client = SimpleNamespace(
        moderations=SimpleNamespace(
            create=AsyncMock(
                return_value=SimpleNamespace(results=[])
            )
        )
    )

    with pytest.raises(
        RuntimeError,
        match="Moderation API returned no results.",
    ):
        asyncio.run(
            moderate_content(client, "Some text to moderate")
        )


def test_moderate_input_rejects_flagged_content():
    result = SimpleNamespace(
        flagged=True,
        categories=SimpleNamespace(
            model_dump=lambda: {"violence": True}
        ),
        category_scores=SimpleNamespace(
            model_dump=lambda: {"violence": 0.95}
        ),
    )

    client = SimpleNamespace(
        moderations=SimpleNamespace(
            create=AsyncMock(
                return_value=SimpleNamespace(results=[result])
            )
        )
    )

    app = SimpleNamespace(
        state=SimpleNamespace(moderation_client=client)
    )

    request = Request({
        "type": "http",
        "app": app,
    })

    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(
            moderate_input(request, "flagged input")
        )

    assert exc_info.value.status_code == 400
    assert exc_info.value.detail == (
        "I can't help with that request. Please rephrase it."
    )
    assert exc_info.value.headers == {
        "X-Error-Code": "CONTENT_POLICY_VIOLATION",
    }

def test_moderate_input_returns_503_when_moderation_fails():
    client = SimpleNamespace(
        moderations=SimpleNamespace(
            create=AsyncMock(
                side_effect=RuntimeError("Provider unavailable")
            )
        )
    )

    app = SimpleNamespace(
        state=SimpleNamespace(moderation_client=client)
    )

    request = Request({
        "type": "http",
        "app": app,
    })

    with pytest.raises(HTTPException) as exc_info:
        asyncio.run(
            moderate_input(request, "Some input")
        )

    assert exc_info.value.status_code == 503
    assert exc_info.value.detail == (
        "Content moderation is temporarily unavailable. "
        "Please try again later."
    )

def test_moderate_response_rejects_flagged_content():
    result = SimpleNamespace(
        flagged=True,
        categories=SimpleNamespace(
            model_dump=lambda: {"violence": True}
        ),
        category_scores=SimpleNamespace(
            model_dump=lambda: {"violence": 0.95}
        ),
    )

    client = SimpleNamespace(
        moderations=SimpleNamespace(
            create=AsyncMock(
                return_value=SimpleNamespace(results=[result])
            )
        )
    )

    app = SimpleNamespace(
        state=SimpleNamespace(moderation_client=client)
    )
    request = Request({"type": "http", "app": app})

    response = AIServiceResponse(
        type="standard",
        status="completed",
        conversation_id="test-conversation",
        data=StandardData(text="Unsafe generated response"),
    )

    moderated_response, safe = asyncio.run(
        moderate_response(request, response)
    )

    assert safe is False
    assert moderated_response.status == "error"
    assert moderated_response.data.text == (
        "I couldn't provide that response. Please try a different request."
    )