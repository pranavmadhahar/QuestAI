from dotenv import load_dotenv
load_dotenv()

from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

from workflows.state import NuancedSupervisorState
from tool_registry.tool_sets import nuanced_workflow_tools
from workflows.nodes.deep_agents import invoke_deep_agent


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

tools = nuanced_workflow_tools + [invoke_deep_agent]

llm_with_tools = llm.bind_tools(tools)


supervisor_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are the supervisor of a nuanced workflow.

Your job is to coordinate complex requests that require
autonomous reasoning, investigation, or multi-step work.

You have access to productivity tools.

Productivity tools:

- Use memory tools when information needs to be stored or
  retrieved from persistent memory.
- Use sequential thinking when the request requires
  structured multi-step reasoning.

Your primary capability is the Deep Agent.

Delegate the user's request to the Deep Agent when it requires:
- autonomous investigation
- multi-step research
- information from multiple sources
- iterative reasoning
- complex comparisons
- adapting the investigation based on intermediate findings

Do not use productivity tools unnecessarily.

After the Deep Agent returns its result, determine whether
the request has been sufficiently handled.
"""
    ),
    (
        "human",
        """Conversation history:
{history}

User query:
{query}

Previous result:
{result}
"""
    )
])


def nuanced_supervisor(
    state: NuancedSupervisorState,
):
    messages = supervisor_prompt.format_messages(
        history=state["messages"],
        query=state["query"],
        result=state.get("result"),
    )

    response = llm_with_tools.invoke(messages)

    update = {
        "messages": [response]
    }

    if not response.tool_calls:
        update["result"] = response.content

    return update