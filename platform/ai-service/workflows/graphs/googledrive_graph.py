
from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import tools_condition

from workflows.nodes.googledrive_agent import googledrive__mcp_agent
from workflows.nodes.googledrive_toolnode import tool_node
from workflows.state import MCPState


def create_googledrive_graph():
    workflow = StateGraph(MCPState)

    workflow.add_node("googledrive_agent", googledrive__mcp_agent)
    workflow.add_node("googledrive_toolnode", tool_node)

    workflow.set_entry_point("googledrive_agent")

    workflow.add_conditional_edges(
        "googledrive_agent",
        tools_condition,
        {
            "tools": "googledrive_toolnode",
            END: END,
        },
    )

    workflow.add_edge("googledrive_toolnode", "googledrive_agent")

    return workflow.compile()
