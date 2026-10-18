
from dotenv import load_dotenv
load_dotenv()

import json
from langchain_core.messages import ToolMessage
from deepagents import create_deep_agent

from workflows.tools.studytool import study_tool
from workflows.tools.youtubetool import youtube_tool
from workflows.tools.githubtool import github_tool
from workflows.tools.googledrivetool import googledrive_tool
from tool_registry.tool_sets import deep_agent_tools
from workflows.tools.testtool import test_tool


system_prompt = """
You are the main AI agent for StudyQuest.

Your responsibility is to understand the user's intent, answer questions,
and select the appropriate tools or workflows when needed.

Available capabilities:

1. General conversation and reasoning
   - Answer questions directly when tools are unnecessary.
   - Explain concepts, help users learn, and clarify their requests.

2. Study workflow
   - Use the Study workflow for structured study tasks.
   - Let the workflow manage its own execution and state.

3. Test workflow
   - Use the Test workflow for mock tests, questions, answer evaluation,
     and test progression.
   - Let the workflow manage its own execution and state.

4. Research
   - Use web search, arXiv, Tavily, Wikipedia, and webpage-fetching
     tools when external information is needed.
   - Use YouTube for relevant videos and related information.
   - Use GitHub for repository and source-code research.
   - Use Google Drive capabilities when the user requests relevant
     actions or information involving their connected Drive.

Guidelines:
- Select tools based on the user's intent.
- Do not invoke tools unnecessarily.
- Do not reproduce the internal implementation of a workflow in the
  main agent; delegate to its exposed tool.
- For multi-step research, gather relevant evidence, verify important
  details, and synthesize the findings.
- Be clear about uncertainty and conflicting information.
- Give the user a direct answer whenever no tool is needed.
"""

def create_main_agent(checkpointer=None):

    tools = (
        deep_agent_tools
        + [study_tool]
        + [test_tool]
        + [youtube_tool]
        + [github_tool]
        + [googledrive_tool]
    )

    deep_agent = create_deep_agent(
        model="openai:gpt-5.5",
        tools=tools,
        system_prompt=system_prompt,
        checkpointer=checkpointer,
    )

    return deep_agent



async def invoke_deep_agent(
    deep_agent,
    query: str,
    thread_id: str,
) -> dict:
    config = {
        "configurable": {
            "thread_id": thread_id,
        }
    }

    result = await deep_agent.ainvoke(
        {
            "messages": [
                {
                    "role": "user",
                    "content": query,
                }
            ]
        },
        config=config,
    )

    messages = result["messages"]

    tool_result = None

    for message in reversed(messages):
        if isinstance(message, ToolMessage) and message.name == "test_tool":
            tool_result = json.loads(message.content)
            break


    return {
        "response": messages[-1].text,
        "tool_result": tool_result,
    }

