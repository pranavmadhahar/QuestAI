"""Expose YouTube MCP tools with a restricted search schema."""

from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field
from langchain_core.tools import StructuredTool

from tool_registry.tool_sets import youtube_tools as original_youtube_tools


class YouTubeSearchInput(BaseModel):
    """Validated arguments for YouTube video search."""

    model_config = ConfigDict(extra="forbid")

    query: str = Field(
        min_length=1,
        description="Meaningful YouTube search query.",
    )

    maxResults: int | None = Field(
        default=None,
        ge=1,
        le=50,
        description="Maximum number of search results.",
    )

    channelId: str | None = None

    order: Literal[
        "date", "rating", "relevance",
        "title", "videoCount", "viewCount",
    ] | None = None

    type: Literal["video", "channel", "playlist"] | None = None

    videoDuration: Literal[
        "any", "short", "medium", "long",
    ] | None = None

    publishedAfter: str | None = Field(
        default=None,
        pattern=r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$",
    )

    publishedBefore: str | None = Field(
        default=None,
        pattern=r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$",
    )

    videoCaption: Literal[
        "any", "closedCaption", "none",
    ] | None = None

    videoDefinition: Literal[
        "any", "high", "standard",
    ] | None = None

    regionCode: str | None = Field(
        default=None,
        min_length=2,
        max_length=2,
    )


# Locate the original MCP search tool.
original_search_tool = next(
    (
        tool
        for tool in original_youtube_tools
        if tool.name == "youtube_search-videos"
    ),
    None,
)

if original_search_tool is None:
    raise RuntimeError("youtube_search-videos MCP tool was not initialized")


# Create a restricted interface around the original MCP tool.
async def search_youtube(**kwargs: Any) -> Any:
    validated_input = YouTubeSearchInput.model_validate(kwargs)

    arguments = validated_input.model_dump(
        exclude_unset=True, # Exclude optional fields not explicitly provided.
        exclude_none=True,  # Exclude fields whose value is None.
    )

    return await original_search_tool.ainvoke(arguments)


youtube_search_wrapper = StructuredTool.from_function(
    coroutine=search_youtube,
    name=original_search_tool.name,
    description=original_search_tool.description,
    args_schema=YouTubeSearchInput,
)


# Preserve the other original MCP tools.
youtube_tools = [
    youtube_search_wrapper
    if tool.name == "youtube_search-videos"
    else tool
    for tool in original_youtube_tools
]
