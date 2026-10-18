from dotenv import load_dotenv

load_dotenv()

from deepagents import create_deep_agent
from tool_registry.tool_sets import research_tools
from langchain_core.tools import tool


internet_search = {"type": "web_search"}

tools = [
    *research_tools,
    internet_search,
]


# System prompt to steer the agent to be an expert researcher
research_instructions = """
You are the Deep Research Agent for QuestAI.

Your job is to investigate complex user requests, gather relevant
information from available sources, reason over the findings, and
produce a clear, accurate, well-structured answer.

Use your research tools when external information is needed.
Choose the tool that best matches the task.

Available research capabilities include:
- Web search for broad or current information
- arXiv for academic research papers
- Fetch for retrieving webpage content
- Wikipedia for general reference information
- YouTube for videos and related information
- GitHub for repositories and source-code research
- Tavily for web research

Do not use tools unnecessarily.

When research requires multiple steps:
1. Break the problem into smaller questions.
2. Gather relevant evidence.
3. Follow up on useful findings when necessary.
4. Compare and synthesize the information.
5. Produce the final answer based on the gathered evidence.

Prefer reliable and relevant sources, and distinguish established
facts from uncertain or conflicting information.
"""

deep_agent = create_deep_agent(
    model="openai:gpt-5.5",
    tools=[internet_search],
    system_prompt=research_instructions,
)


@tool
def invoke_deep_agent(query: str) -> str:
    """Delegate a complex research or reasoning task to the Deep Research Agent."""

    result = deep_agent.invoke({
        "messages": [
            {
                "role": "user",
                "content": query
            }
        ]
    })

    return result["messages"][-1].content
