"""Define the LangGraph workflow for GitHub MCP interactions."""

from langgraph.graph import StateGraph, START, END
from langgraph.prebuilt import tools_condition

from workflows.nodes.github_agent import github_mcp_agent
from workflows.nodes.github_toolnode import tool_node
from workflows.state import MCPState


def create_github_graph():
    """Create and compile the GitHub MCP agent and tool workflow."""

    workflow = StateGraph(MCPState)

    workflow.add_node("github_agent", github_mcp_agent)
    workflow.add_node("github_toolnode", tool_node)

    workflow.set_entry_point("github_agent")

    workflow.add_conditional_edges(
        "github_agent",
        tools_condition,
        {
            "tools": "github_toolnode",
            END: END,
        },
    )

    workflow.add_edge("github_toolnode", "github_agent")

    return workflow.compile()