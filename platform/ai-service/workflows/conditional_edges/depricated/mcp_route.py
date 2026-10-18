from workflows.state import MCPState

def mcp_route(state: MCPState):
    last_message = state["messages"][-1]

    if last_message.tool_calls:
        return "tools"

    return "end"