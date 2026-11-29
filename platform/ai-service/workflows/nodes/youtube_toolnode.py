"""Define the LangGraph tool node for YouTube MCP operations."""

from langgraph.prebuilt import ToolNode
from tool_registry.youtube_tools import youtube_tools


tools = youtube_tools

# Execute YouTube tools using the messages field in the graph state.
tool_node = ToolNode(
    tools,
    messages_key="messages"
)