
from langgraph.graph import StateGraph, END

from workflows.nodes.deterministic_supervisor import deterministic_supervisor
from workflows.conditional_edges.deterministic_supervisor_route import supervisor_route_decision

from workflows.graphs.study_graph import create_study_graph
from workflows.graphs.test_graph import create_test_graph
from workflows.graphs.mcp_graph import create_mcp_graph

from workflows.state import DeterministicSupervisorState


def create_deterministic_graph():

    study_graph = create_study_graph()
    test_graph = create_test_graph()
    mcp_graph = create_mcp_graph()

    workflow = StateGraph(DeterministicSupervisorState)

    workflow.add_node("deterministic_supervisor", deterministic_supervisor)

    workflow.add_node("study", study_graph)
    workflow.add_node("test", test_graph)
    workflow.add_node("mcp", mcp_graph)

    workflow.set_entry_point("deterministic_supervisor")

    workflow.add_conditional_edges(
        "deterministic_supervisor",
        supervisor_route_decision,
        {
            "study": "study",
            "test": "test",
            "mcp": "mcp",
            "deterministic_supervisor": "deterministic_supervisor",
            "end": END,
        },
    )

    workflow.add_edge("study", "deterministic_supervisor")
    workflow.add_edge("test", "deterministic_supervisor")
    workflow.add_edge("mcp", "deterministic_supervisor")

    return workflow.compile()
