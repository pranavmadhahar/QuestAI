"""Provide content moderation for the AI service."""

from dataclasses import dataclass

from openai import AsyncOpenAI


MODERATION_MODEL = "omni-moderation-latest"


@dataclass(frozen=True)
class ModerationDecision:
    """Represent the result of a moderation check."""

    flagged: bool
    categories: dict[str, bool]
    category_scores: dict[str, float]


async def moderate_content(
    client: AsyncOpenAI,
    text: str,
) -> ModerationDecision:
    """Check text using the OpenAI Moderation API."""

    if not text.strip():
        return ModerationDecision(
            flagged=False,
            categories={},
            category_scores={},
        )

    response = await client.moderations.create(
        model=MODERATION_MODEL,
        input=text,
    )

    if not response.results:
        raise RuntimeError("Moderation API returned no results.")

    result = response.results[0]

    return ModerationDecision(
        flagged=result.flagged,
        categories=result.categories.model_dump(),
        category_scores=result.category_scores.model_dump(),
    )