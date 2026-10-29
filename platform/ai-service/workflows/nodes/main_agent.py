
from dotenv import load_dotenv
load_dotenv()

import re
import json
from langchain_core.messages import ToolMessage
from deepagents import create_deep_agent
from pydantic import BaseModel

from typing import Literal
from pydantic import BaseModel, Field, model_validator

from workflows.tools.studytool import study_tool
from workflows.tools.youtubetool import youtube_tool
from workflows.tools.githubtool import github_tool
from workflows.tools.googledrivetool import googledrive_tool
from tool_registry.tool_sets import deep_agent_tools
from workflows.tools.testtool import test_tool

from workflows.runtime_context import StudyQuestContext
from workflows.tools.filesystem_tools import filesystem_wrapper_tools


class MainAgentSource(BaseModel):
    title: str
    url: str
    description: str | None = None
    source_type: Literal["web", "youtube", "document", "other"] = "web"


class MainAgentResponse(BaseModel):
    """Structured final answer produced by the Main Agent."""

    type: Literal["standard", "content"] = Field(
        description=(
            "'standard' for conversational answers; "
            "'content' for reusable artifacts such as notes and reports."
        )
    )
    text: str | None = Field(
        default=None,
        description="The complete answer for a standard response.",
    )
    title: str | None = Field(
        default=None,
        description="The title for a content artifact.",
    )
    content: str | None = Field(
        default=None,
        description="The complete Markdown content for a content artifact.",
    )
    sources: list[MainAgentSource] = Field(default_factory=list)


    @model_validator(mode="after")
    def validate_response_fields(self):
        if self.type == "standard" and self.text is None:
            raise ValueError("A standard response requires text.")

        if self.type == "content":
            if not self.title or self.content is None:
                raise ValueError(
                    "A content response requires a title and content."
                )

        return self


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

Final response formatting:
- Return a standard response for normal conversation, explanations,
  and direct answers.
- Return a content response for reusable artifacts such as notes,
  reports, study guides, and structured learning material.

- When the user asks to retrieve or display a saved note, return a
  content response, not a standard response.
- For a single note, use the note's title as the response title and
  include its complete saved content in the content field.
- For multiple notes, use an appropriate collection title and include
  each retrieved note's title and complete saved content as separate
  Markdown sections.
- Use only the notes returned by the retrieval tool. Do not invent,
  omit, or unnecessarily rewrite their contents.
- Creating, updating, or deleting a note should still receive a
  standard confirmation response.

- For standard responses, populate type and text.
- For content responses, populate type, title, and content.
- Write content artifacts in Markdown.
- Include sources when supported by the information actually retrieved.
- Do not invent source URLs.
- Never use the final response format to represent test questions
  or test results. The Test workflow handles those through its tool
  result and the FastAPI orchestration layer.
"""

def create_main_agent(checkpointer=None):
    # Remove the original filesystem MCP tools so the agent
    # cannot bypass the context-aware wrapper.

    tools = (
        filesystem_wrapper_tools
        + [study_tool]
        + [test_tool]
        + [youtube_tool]
        + [github_tool]
        + [googledrive_tool]
    )

    print("\n=== MAIN AGENT TOOLS ===")
    for tool in tools:
        print(tool.name)

    print("\n=== SUBDOMAIN WRAPPERS ===")
    for tool in filesystem_wrapper_tools:
        if "subdomain" in tool.name:
            print(tool.name)

    deep_agent = create_deep_agent(
        model="openai:gpt-5.5",
        tools=tools,
        system_prompt=system_prompt,
        response_format=MainAgentResponse,
        checkpointer=checkpointer,
        context_schema=StudyQuestContext,
    )

    return deep_agent



async def invoke_deep_agent(
    deep_agent,
    query: str,
    thread_id: str,
    user_id: int | None,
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
        context=StudyQuestContext(user_id=user_id),
    )

    messages = result["messages"]

    # Locate the current user turn in the checkpointed message history.
    last_user_index = max(
        (
            index
            for index, message in enumerate(messages)
            if getattr(message, "type", None) == "human"
        ),
        default=-1,
    )

    # Extract only a test_tool result from the current turn.
    tool_result = None

    for message in reversed(messages[last_user_index + 1:]):
        if (
            isinstance(message, ToolMessage)
            and message.name == "test_tool"
        ):
            if isinstance(message.content, str):
                tool_result = json.loads(message.content)
            else:
                tool_result = message.content
            break

    # The final answer is now a validated structured response.
    structured_response = result.get("structured_response")

    if structured_response is None:
        raise RuntimeError(
            "Main Agent did not return a structured response."
        )

    response = (
        structured_response.model_dump()
        if isinstance(structured_response, BaseModel)
        else structured_response
    )

    return {
        "response": response,
        "tool_result": tool_result,
    }


class StructuredTextExtractor:
    """Extract the text/content value from a streamed JSON response."""

    def __init__(self):
        self.raw = ""
        self.scan_position = 0
        self.value_raw = ""
        self.field_found = False
        self.escaped = False
        self.emitted = ""
        self.value_complete = False


    def feed(self, fragment: str) -> str:
        if self.value_complete:
            return ""

        self.raw += fragment

        if not self.field_found:
            match = re.search(
                r'"(text|content)"\s*:\s*"',
                self.raw,
            )

            if match is None:
                return ""

            self.field_found = True
            self.scan_position = match.end()

        while self.scan_position < len(self.raw):
            char = self.raw[self.scan_position]
            self.scan_position += 1

            if self.escaped:
                self.value_raw += char
                self.escaped = False

            elif char == "\\":
                self.value_raw += char
                self.escaped = True

            elif char == '"':
                self.value_complete = True
                break

            else:
                self.value_raw += char

        # Decode only complete JSON escape sequences.
        candidate = self.value_raw

        while candidate:
            try:
                decoded = json.loads('"' + candidate + '"')
                break
            except json.JSONDecodeError:
                candidate = candidate[:-1]
        else:
            decoded = ""

        if decoded.startswith(self.emitted):
            delta = decoded[len(self.emitted):]
            self.emitted = decoded
            return delta

        return ""


async def stream_deep_agent(
    deep_agent,
    query: str,
    thread_id: str,
    user_id: int | None,
):
    config = {"configurable": {"thread_id": thread_id}}
    context = StudyQuestContext(user_id=user_id)

    extractor = StructuredTextExtractor()
    final_state = None
    test_tool_result = None

    async for mode, chunk in deep_agent.astream(
        {
            "messages": [
                {"role": "user", "content": query}
            ]
        },
        config=config,
        context=context,
        stream_mode=["messages", "values"],
    ):
        # Keep your existing event-handling code here.
        if mode == "values":
            final_state = chunk
            messages = chunk.get("messages", [])

            # Detect a test-start action before streaming its placeholder
            # response as ordinary chat text.
            last_user_index = max(
                (
                    i for i, message in enumerate(messages)
                    if getattr(message, "type", None) == "human"
                ),
                default=-1,
            )

            for message in reversed(messages[last_user_index + 1:]):
                if (
                    isinstance(message, ToolMessage)
                    and message.name == "test_tool"
                ):
                    test_tool_result = (
                        json.loads(message.content)
                        if isinstance(message.content, str)
                        else message.content
                    )
                    break

        elif mode == "messages":
            message_chunk, metadata = chunk

            # Only extract ordinary text blocks. Never forward reasoning
            # blocks or tool-call arguments to the client.
            if test_tool_result and test_tool_result.get("action") == "start_test":
                continue

            content = message_chunk.content

            if isinstance(content, str):
                blocks = [{"type": "text", "text": content}]
            elif isinstance(content, list):
                blocks = content
            else:
                blocks = []

            for block in blocks:
                if not isinstance(block, dict) or block.get("type") != "text":
                    continue

                fragment = block.get("text", "")
                if not isinstance(fragment, str):
                    continue

                delta = extractor.feed(fragment)

                if delta:
                    yield {
                        "event": "delta",
                        "data": {"text": delta},
                    }


    if final_state is None:
        raise RuntimeError("Main Agent stream returned no final state.")

    structured_response = final_state.get("structured_response")

    if structured_response is None:
        raise RuntimeError(
            "Main Agent did not return a structured response."
        )

    response = (
        structured_response.model_dump()
        if isinstance(structured_response, BaseModel)
        else structured_response
    )

    yield {
        "event": "complete",
        "data": {
            "response": response,
            "tool_result": test_tool_result,
        },
    }