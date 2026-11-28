"""Define the LangGraph tool node for YouTube MCP operations."""

from typing import Literal

from langchain_core.tools import StructuredTool
from langgraph.prebuilt import ToolNode
from pydantic import BaseModel, ConfigDict, Field, field_validator

from tool_registry.tool_sets import youtube_tools


class YouTubeSearchArgs(BaseModel):
    """Validate arguments passed to the external YouTube search MCP tool."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    query: str = Field(min_length=1)
    maxResults: int | None = Field(default=None, ge=1, le=50)
    channelId: str | None = None
    order: Literal[
        "date", "rating", "relevance", "title", "videoCount", "viewCount"
    ] | None = None
    type: Literal["video", "channel", "playlist"] | None = None
    videoDuration: Literal["any", "short", "medium", "long"] | None = None
    publishedAfter: str | None = None
    publishedBefore: str | None = None
    videoCaption: Literal["any", "closedCaption", "none"] | None = None
    videoDefinition: Literal["any", "high", "standard"] | None = None
    regionCode: str | None = Field(
        default=None,
        min_length=2,
        max_length=2,
        pattern=r"^[A-Z]{2}$",
    )
    pageToken: str | None = Field(
        default=None,
        description=(
            "Optional continuation token returned by a previous successful "
            "YouTube search. Omit this field on the first search."
        ),
    )

    @field_validator(
        "channelId",
        "publishedAfter",
        "publishedBefore",
        "regionCode",
        "pageToken",
        mode="before",
    )
    @classmethod
    def omit_blank_optional_values(cls, value):
        """Treat blank optional strings as omitted values."""

        if isinstance(value, str) and not value.strip():
            return None

        return value


youtube_search_tool = next(
    (
        tool for tool in youtube_tools
        if tool.name == "youtube_search-videos"
    ),
    None,
)

if youtube_search_tool is None:
    raise RuntimeError(
        "The expected YouTube MCP search tool 'youtube_search-videos' "
        "was not discovered."
    )


async def validated_youtube_search(**kwargs):
    """Validate and clean arguments before invoking the external MCP tool."""

    arguments = YouTubeSearchArgs.model_validate(kwargs).model_dump(
        exclude_none=True
    )

    return await youtube_search_tool.ainvoke(arguments)


validated_youtube_search_tool = StructuredTool.from_function(
    coroutine=validated_youtube_search,
    name=youtube_search_tool.name,
    description=youtube_search_tool.description,
    args_schema=YouTubeSearchArgs,
)

# Replace only the search tool; keep the remaining YouTube MCP tools unchanged.
tools = [
    validated_youtube_search_tool if tool is youtube_search_tool else tool
    for tool in youtube_tools
]

# Execute YouTube tools using the messages field in the graph state.
tool_node = ToolNode(
    tools,
    messages_key="messages",
)
