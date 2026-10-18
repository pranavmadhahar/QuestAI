
from langgraph.prebuilt import ToolNode
from tool_registry.tool_sets import google_drive_tools


tools = google_drive_tools

tool_node = ToolNode(
    tools,
    messages_key="messages"
)
