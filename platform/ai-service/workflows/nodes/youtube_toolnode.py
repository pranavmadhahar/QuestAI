
from langgraph.prebuilt import ToolNode
from tool_registry.tool_sets import youtube_tools


tools = youtube_tools

tool_node = ToolNode(
    tools,
    messages_key="messages"
)
