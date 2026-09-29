
from dotenv import load_dotenv
load_dotenv()

from typing import Literal
from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain_core.messages import SystemMessage, HumanMessage


class RouteDecision(BaseModel):
    route: Literal["study", "test", "nuanced"]


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

router_llm = llm.with_structured_output(RouteDecision)


system_prompt = """
You are the router for StudyQuest.

Decide which execution path should handle the user's request.

Routes:

1. study
Use when the user wants a direct explanation, teaching,
summarization, clarification, or straightforward study assistance
that can be handled directly.

2. test
Use when the user explicitly wants to be tested, quizzed,
examined, or given practice questions.

3. nuanced
Use when the request requires multiple steps, external research,
web search, comparison of sources, current/latest information,
complex reasoning, planning, or coordination of multiple tools
or workflows.

Important:
- Requests involving "latest", "recent", "current", "research",
  "compare sources", or external information should normally be
  routed to nuanced.
- Do not route a request to study merely because it is educational.
- Choose exactly one route.
"""

def route_query(query: str) -> RouteDecision:
    response = router_llm.invoke([
        SystemMessage(content=system_prompt),
        HumanMessage(content=query)
    ])

    return response
