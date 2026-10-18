from langgraph.prebuilt import ToolNode
from tool_registry.tool_sets import research_tools


tools = research_tools

study_tool_node = ToolNode(
    tools,
    messages_key="messages"
)