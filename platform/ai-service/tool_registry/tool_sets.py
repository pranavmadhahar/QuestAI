from .all_tools import tools
from questai_mcp_client.config import SERVERS


tool_sets = {}

# mcp name mapped with the list of its tools
for mcp_name in SERVERS:
    tool_sets[mcp_name] = [
        tool for tool in tools
        if tool.name.startswith(mcp_name + "_")
    ]


filesystem_tools = tool_sets.get("filesystem", [])
tavily_tools = tool_sets.get("tavily", [])
math_tools = tool_sets.get("math", [])
fetch_tools = tool_sets.get("fetch", [])
memory_tools = tool_sets.get("memory", [])
arxiv_tools = tool_sets.get("arxiv", [])
wikipedia_tools = tool_sets.get("wikipedia", [])
youtube_tools = tool_sets.get("youtube", [])
github_tools = tool_sets.get("github", [])
google_drive_tools = tool_sets.get("google_drive", [])
sequential_thinking_tools = tool_sets.get("sequential_thinking", [])
todo_tools = tool_sets.get("todo", [])


deep_agent_tools = arxiv_tools + fetch_tools + tavily_tools + wikipedia_tools + filesystem_tools + sequential_thinking_tools + memory_tools