from typing import Literal

from workflows.state import DeterministicSupervisorState


def supervisor_route_decision(
    state: DeterministicSupervisorState
) -> Literal[
    "study",
    "test",
    "mcp",
    "deterministic_supervisor",
    "end",
]:

    if state["action"] == "end":
        return "end"

    if state["action"] == "plan":
        return "deterministic_supervisor"

    for task in state.get("tasks", []):
        if task["task_id"] == state.get("current_task"):
            return task["worker"]

    raise ValueError("Current task not found")