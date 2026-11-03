
from dotenv import load_dotenv
load_dotenv()

from workflows.llm import llm
from workflows.state import MCPState
from tool_registry.tool_sets import youtube_tools


tools = youtube_tools

llm_with_tools = llm.bind_tools(tools)


async def youtube_mcp_agent(state: MCPState):
    response = await llm_with_tools.ainvoke(state["messages"])
    return {"messages": [response]}
