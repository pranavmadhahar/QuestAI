from langgraph.prebuilt import ToolNode
from workflows.nodes.deep_agents import invoke_deep_agent
from tool_registry.tool_sets import tool_node_tools, productivity_tools


tools = tool_node_tools + productivity_tools + [invoke_deep_agent]

tool_node = ToolNode(
    tools,
    messages_key="messages"
)