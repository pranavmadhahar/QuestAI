"""Define the LangGraph tool node for GitHub MCP operations."""

from langgraph.prebuilt import ToolNode
from tool_registry.tool_sets import github_tools


tools = github_tools

tool_node = ToolNode(
    tools,
    messages_key="messages"
)
