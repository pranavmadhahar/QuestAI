from typing import Literal
from workflows.state import AppState

def route_next(state: AppState) -> Literal[
    "deterministic",
    "nuanced",
    "default"
]:
    return state["route"]

