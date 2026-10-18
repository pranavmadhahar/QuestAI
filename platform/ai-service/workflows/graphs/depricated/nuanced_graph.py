
from langgraph.graph import StateGraph, START, END

from workflows.nodes.nuanced_supervisor import nuanced_supervisor
from workflows.conditional_edges.nuanced_supervisor_route import nuanced_supervisor_route
from workflows.nodes.tool_node import tool_node

from workflows.state import NuancedSupervisorState

def create_nuanced_graph():
    workflow = StateGraph(NuancedSupervisorState)


    workflow.add_node("nuanced_supervisor", nuanced_supervisor)
    workflow.add_node("tool_node", tool_node)
    workflow.set_entry_point("nuanced_supervisor")

    workflow.add_conditional_edges("nuanced_supervisor", nuanced_supervisor_route, 
        {
            "tools": "tool_node",
            "end": END,
        },)

    workflow.add_edge("tool_node", "nuanced_supervisor")

    return workflow.compile()
