
from dotenv import load_dotenv
load_dotenv()

from langchain_openai import ChatOpenAI
from workflows.state import MCPState
from tool_registry.tool_sets import google_drive_tools


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

tools = google_drive_tools

llm_with_tools = llm.bind_tools(tools)


async def googledrive__mcp_agent(state: MCPState):
    response = await llm_with_tools.ainvoke(state["messages"])
    return {"messages": [response]}
