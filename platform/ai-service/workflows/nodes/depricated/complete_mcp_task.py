from workflows.state import MCPState

def complete_mcp_task(state: MCPState):

    task = {
        **state["task"],
        "status": "completed",
    }

    return {
        "task": task,
    }