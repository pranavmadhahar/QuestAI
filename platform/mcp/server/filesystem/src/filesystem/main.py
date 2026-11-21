"""Initialize and run the QuestAI filesystem MCP server."""

from fastmcp import FastMCP

from filesystem.tools.registers import (
    register_domain_tools,
    register_file_tools,
    register_note_tools
)


mcp = FastMCP("filesystem-mcp-server")

# Register domain, file, and note operations with the MCP server.
register_domain_tools(mcp)
register_file_tools(mcp)
register_note_tools(mcp)


if __name__ == "__main__":
    mcp.run()