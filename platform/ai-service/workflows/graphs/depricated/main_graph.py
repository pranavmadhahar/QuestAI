
from langgraph.graph import StateGraph, START, END

from workflows.nodes.router import route_query
from workflows.conditional_edges.route_next import route_next
from workflows.nodes.default_route import default_route

from workflows.graphs.deterministic_graph import create_deterministic_graph
from workflows.graphs.nuanced_graph import create_nuanced_graph

from workflows.state import AppState

def create_main_graph(checkpointer=None):

    workflow = StateGraph(AppState)

    deterministic_graph = create_deterministic_graph()
    nuanced_graph = create_nuanced_graph()

    workflow.add_node("router", route_query)
    workflow.add_node("deterministic", deterministic_graph)
    workflow.add_node("nuanced", nuanced_graph)
    workflow.add_node("default", default_route)

    workflow.add_edge(START, "router")

    workflow.add_conditional_edges(
        "router",
        route_next,
        {
            "deterministic_supervisor": "deterministic",
            "nuanced_supervisor": "nuanced",
            "default_route": "default",
        },
    )

    workflow.add_edge("deterministic", END)
    workflow.add_edge("nuanced", END)
    workflow.add_edge("default", END)

    return workflow.compile()
