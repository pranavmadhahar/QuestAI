"""Define the GitHub MCP agent and its available tools."""

from workflows.llm import llm
from workflows.state import MCPState
from tool_registry.tool_sets import github_tools


tools = github_tools

llm_with_tools = llm.bind_tools(tools)


async def github_mcp_agent(state: MCPState):
    response = await llm_with_tools.ainvoke(state["messages"])
    return {"messages": [response]}
