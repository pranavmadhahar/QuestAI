from langgraph.prebuilt import ToolNode
from workflows.nodes.deep_agents import invoke_deep_agent
from tool_registry.tool_sets import mcp_tool_node_tools

tools = mcp_tool_node_tools

tools_list = ToolNode(
    tools,
    messages_key="messages"
)