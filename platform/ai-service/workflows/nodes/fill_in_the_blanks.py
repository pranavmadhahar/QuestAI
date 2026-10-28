
import json

from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage, ToolMessage

from workflows.state import TestState
from tool_registry.tool_sets import tavily_tools, arxiv_tools


DEFAULT_TEST_TYPE = "mcq"
DEFAULT_QUESTION_COUNT = 5
MAX_RESEARCH_ROUNDS = 3

research_tools = tavily_tools + arxiv_tools
research_tools_by_name = {
    tool.name: tool for tool in research_tools
}

llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0,
)


class PreparedContext(BaseModel):
    context: list[str]


context_llm = llm.with_structured_output(PreparedContext)


def _serialize(value, limit=6000):
    if isinstance(value, str):
        result = value
    else:
        result = json.dumps(value, default=str)

    return result[:limit]



async def _prepare_context(query: str):
    """Search with Tavily/arXiv and turn results into test-ready context."""

    print("RECOVERY: Starting external research")
    print("RECOVERY: Available tools:", [
        tool.name for tool in research_tools
    ])

    if not research_tools:
        print("RECOVERY ERROR: No Tavily/arXiv tools registered")
        return [], []

    messages = [
        SystemMessage(content="""
You prepare reliable research context for a study test.

Use only the available Tavily and arXiv tools.
Search for information relevant to the user's requested subject.
Use arXiv when academic papers are relevant; use Tavily for
broader web research.

Do not claim research supports something unless the returned
tool results support it. Stop when you have enough relevant
material. Do not generate test questions.
"""),
        HumanMessage(content=f"Find relevant research for: {query}"),
    ]

    research_results = []

    for round_number in range(MAX_RESEARCH_ROUNDS):
        print(f"RECOVERY: Research round {round_number + 1}")

        response = llm.bind_tools(research_tools).invoke(messages)
        messages.append(response)

        if not response.tool_calls:
            print("RECOVERY: Model returned no tool calls")
            break

        for call in response.tool_calls:
            tool = research_tools_by_name.get(call["name"])

            print("RECOVERY: Requested tool:", call["name"])

            if tool is None:
                print("RECOVERY ERROR: Tool not found:", call["name"])
                messages.append(
                    ToolMessage(
                        content=f"Tool {call['name']} is unavailable.",
                        tool_call_id=call["id"],
                    )
                )
                continue

            try:
                result = await tool.ainvoke(call["args"])
                result_text = _serialize(result)

                print(
                    f"RECOVERY: {tool.name} returned "
                    f"{len(result_text)} characters"
                )

                research_results.append({
                    "tool": tool.name,
                    "result": result_text,
                })

                messages.append(
                    ToolMessage(
                        content=result_text,
                        tool_call_id=call["id"],
                    )
                )

            except Exception as exc:
                print(
                    f"RECOVERY ERROR: {tool.name} failed: "
                    f"{type(exc).__name__}: {exc}"
                )

                messages.append(
                    ToolMessage(
                        content=(
                            f"Tool failed: {type(exc).__name__}: {exc}"
                        ),
                        tool_call_id=call["id"],
                    )
                )

    print(
        "RECOVERY: Successful tool results:",
        len(research_results),
    )

    if not research_results:
        print("RECOVERY ERROR: No successful research results")
        return [], []

    prepared = context_llm.invoke([
        SystemMessage(content="""
Create concise, accurate study context from the research results.
Return a list of useful factual passages that can support test
questions. Do not add unsupported facts or invent citations.
If the results do not contain enough relevant information,
return an empty context list.
"""),
        HumanMessage(content=(
            f"User's requested subject:\n{query}\n\n"
            f"Research results:\n"
            f"{_serialize(research_results, limit=16000)}"
        )),
    ])

    context = prepared.context

    print("RECOVERY: Prepared context passages:", len(context))

    sources = [
        {
            "source_type": "web_research",
            "tool": item["tool"],
            "result": item["result"],
        }
        for item in research_results
    ]

    return context, sources



async def fill_in_the_blanks(state: TestState):
    updates = {}
    notices = []

    # Preserve settings already supplied or extracted from the request.
    if not state.get("test_type"):
        updates["test_type"] = DEFAULT_TEST_TYPE
        notices.append("Using multiple-choice format by default.")

    if not state.get("question_count"):
        updates["question_count"] = DEFAULT_QUESTION_COUNT
        notices.append("Using 5 questions by default.")

    context = state.get("context") or []
    sources = state.get("sources") or []
    status = state.get("status")

    if status == "insufficient_context" or not context:
        context, sources = await _prepare_context(state["query"])

        if context:
            updates["context"] = context
            updates["sources"] = sources
            updates["status"] = "context_found"
            updates["context_origin"] = "web_research"
            notices.insert(
                0,
                "Your uploaded study material did not provide enough "
                "context for this topic, so this test uses web/academic "
                "research instead.",
            )
        else:
            updates["context"] = []
            updates["sources"] = []
            updates["status"] = "insufficient_context"
            updates["context_origin"] = "unavailable"
            notices.append(
                "I couldn't find enough relevant information through "
                "external research to create this test."
            )
    else:
        updates["context_origin"] = "uploaded_material"

    updates["recovery_notice"] = " ".join(notices) or None

    return updates
