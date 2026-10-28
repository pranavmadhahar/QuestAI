import asyncio
from dataclasses import dataclass

from langchain.tools import tool, ToolRuntime
from langgraph.prebuilt import ToolNode
from langchain_core.messages import AIMessage
from langgraph.graph import MessagesState, StateGraph, START, END


@dataclass
class TestContext:
    user_id: int | None


@tool
def inspect_runtime(
    query: str,
    runtime: ToolRuntime[TestContext],
) -> dict:
    """Return the query and injected user ID."""
    return {
        "query": query,
        "user_id": runtime.context.user_id,
    }


async def main():
    builder = StateGraph(MessagesState)
    builder.add_node("tools", ToolNode([inspect_runtime]))
    builder.add_edge(START, "tools")
    builder.add_edge("tools", END)
    graph = builder.compile()

    result = await graph.ainvoke(
        {
            "messages": [
                AIMessage(
                    content="",
                    tool_calls=[
                        {
                            "name": "inspect_runtime",
                            "args": {"query": "test"},
                            "id": "call_1",
                            "type": "tool_call",
                        }
                    ],
                )
            ]
        },
        context=TestContext(user_id=123),
    )

    print(result["messages"][-1].content)


asyncio.run(main())