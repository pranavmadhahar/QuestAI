"""Provide authenticated Google Drive operations through an AI-powered tool."""

from pathlib import Path
from uuid import uuid4

from langchain.tools import ToolRuntime
from langchain_core.messages import HumanMessage
from langchain_core.tools import tool
from langgraph.prebuilt import ToolNode

from workflows.llm import llm
from workflows.runtime_context import StudyQuestContext
from core.mcp_oauth_flow import get_google_drive_tools


def redirect_download_paths(response):
    """Redirect Google Drive downloads into the shared Downloads directory."""

    updated_tool_calls = []

    for tool_call in response.tool_calls:
        tool_name = (
            tool_call["name"]
            .replace("_", "")
            .replace("-", "")
            .lower()
        )

        if not tool_name.endswith("downloadfile"):
            updated_tool_calls.append(tool_call)
            continue

        args = dict(tool_call["args"])
        requested_path = args.get("localPath")

        if not isinstance(requested_path, str) or not requested_path.strip():
            raise ValueError(
                "Google Drive downloadFile requires a valid localPath."
            )

        filename = Path(requested_path).name

        if filename in {"", ".", ".."}:
            raise ValueError("Invalid Google Drive download filename.")

        download_directory = (
            Path.home() / "Downloads" / uuid4().hex
        )

        download_directory.mkdir(parents=True, exist_ok=False)

        args["localPath"] = str(download_directory / filename)

        updated_tool_calls.append({
            **tool_call,
            "args": args,
        })

    return response.model_copy(
        update={"tool_calls": updated_tool_calls}
    )


@tool
async def googledrive_tool(
    query: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> str:
    """
    Search, retrieve, create, update, and manage files in the
    user's connected Google Drive.

    Use this tool whenever the user requests an action involving
    their Google Drive.
    """

    user_id = runtime.context.user_id

    if user_id is None:
        return "Google Drive requires an authenticated user session."

    # Retrieve tools authenticated for this particular user.
    tools = await get_google_drive_tools(user_id)

    if not tools:
        return "No Google Drive tools are currently available."

    # Bind the dynamically retrieved tools to the LLM.
    llm_with_tools = llm.bind_tools(tools)

    # ToolNode executes the selected MCP tools.
    tool_node = ToolNode(tools)

    messages = [HumanMessage(content=query)]

    # Execute the tool-calling loop.
    for _ in range(8):

        response = await llm_with_tools.ainvoke(messages)

        # Enforce the shared download directory before tool execution.
        response = redirect_download_paths(response)

        messages.append(response)

        # No more tool calls: return the final answer.
        if not response.tool_calls:
            content = response.content

            if isinstance(content, str):
                return content

            if isinstance(content, list):
                return "\n".join(
                    block["text"]
                    for block in content
                    if isinstance(block, dict)
                    and block.get("type") == "text"
                )

            return str(content)

        # Execute the selected Google Drive operations.
        result = await tool_node.ainvoke({
            "messages": messages
        })

        messages.extend(result["messages"])

    return "Google Drive operation exceeded the maximum tool execution steps."
