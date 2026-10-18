# workflows/conditional_edges/nuanced_supervisor_route.py

from typing import Literal

from workflows.state import NuancedSupervisorState


def nuanced_supervisor_route(
    state: NuancedSupervisorState,
) -> Literal["tools", "end"]:

    last_message = state["messages"][-1]

    if last_message.tool_calls:
        return "tools"

    return "end"