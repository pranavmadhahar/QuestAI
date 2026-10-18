from dotenv import load_dotenv
load_dotenv()

from langchain_openai import ChatOpenAI
from workflows.state import MCPState
from tool_registry.tool_sets import mcp_tool_node_tools


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

tools = mcp_tool_node_tools

llm_with_tools = llm.bind_tools(tools)

from langchain_core.messages import HumanMessage

from langchain_core.messages import HumanMessage

async def mcp_agent(state: MCPState):

    messages = state.get("messages")

    if not messages:
        messages = [HumanMessage(content=state["task"]["description"])]

    response = await llm_with_tools.ainvoke(messages)

    return {
        "messages": [response],
    }