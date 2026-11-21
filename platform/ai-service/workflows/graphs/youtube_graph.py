"""Define the LangGraph workflow for YouTube MCP interactions."""

from langgraph.graph import StateGraph, END
from langgraph.prebuilt import tools_condition

from workflows.nodes.youtube_agent import youtube_mcp_agent
from workflows.nodes.youtube_toolnode import tool_node
from workflows.state import MCPState


def create_youtube_graph():
    """Create and compile the YouTube MCP agent and tool workflow."""

    workflow = StateGraph(MCPState)

    workflow.add_node("youtube_agent", youtube_mcp_agent)
    workflow.add_node("youtube_toolnode", tool_node)

    workflow.set_entry_point("youtube_agent")

    workflow.add_conditional_edges(
        "youtube_agent",
        tools_condition,
        {
            "tools": "youtube_toolnode",
            END: END,
        },
    )

    workflow.add_edge("youtube_toolnode", "youtube_agent")

    return workflow.compile()