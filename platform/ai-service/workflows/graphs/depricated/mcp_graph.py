
from langgraph.graph import StateGraph, START, END

from workflows.nodes.mcp_agent import mcp_agent
from workflows.nodes.mcp_tool_node import tools_list
from workflows.nodes.complete_mcp_task import complete_mcp_task
from workflows.conditional_edges.mcp_route import mcp_route

from workflows.state import MCPState


def create_mcp_graph():

    workflow = StateGraph(MCPState)

    workflow.add_node("mcp", mcp_agent)
    workflow.add_node("mcp_tool_node", tools_list)
    workflow.set_entry_point("mcp")
    workflow.add_node("complete_mcp_task", complete_mcp_task)

    workflow.add_conditional_edges("mcp", mcp_route,


        {
            "tools": "mcp_tool_node",
            "end": "complete_mcp_task",
        },
    )


    workflow.add_edge("mcp_tool_node", "mcp")
    workflow.add_edge("complete_mcp_task", END)

    graph = workflow.compile()

    return graph
