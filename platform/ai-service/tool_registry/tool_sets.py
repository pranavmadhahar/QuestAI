"""Group initialized MCP tools by their configured server names."""

from .all_tools import tools
from questai_mcp_client.config import SERVERS


tool_sets = {}

# Map each configured MCP server name to its corresponding tools.
for mcp_name in SERVERS:
    tool_sets[mcp_name] = []

    for tool in tools:
        if tool.name.startswith(mcp_name + "_"):
            tool_sets[mcp_name].append(tool)


filesystem_tools = tool_sets.get("filesystem", [])
tavily_tools = tool_sets.get("tavily", [])
math_tools = tool_sets.get("math", [])
fetch_tools = tool_sets.get("fetch", [])
memory_tools = tool_sets.get("memory", [])
arxiv_tools = tool_sets.get("arxiv", [])
wikipedia_tools = tool_sets.get("wikipedia", [])
youtube_tools = tool_sets.get("youtube", [])
github_tools = tool_sets.get("github", [])
sequential_thinking_tools = tool_sets.get("sequential_thinking", [])
todo_tools = tool_sets.get("todo", [])


deep_agent_tools = arxiv_tools + fetch_tools + tavily_tools + wikipedia_tools + filesystem_tools + sequential_thinking_tools + memory_tools

