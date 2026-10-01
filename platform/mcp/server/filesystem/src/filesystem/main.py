from fastmcp import FastMCP

from filesystem.tools.registers import (
    register_domain_tools,
    register_file_tools,
    register_note_tools
)


mcp = FastMCP("filesystem-mcp-server")

register_domain_tools(mcp)
register_file_tools(mcp)
register_note_tools(mcp)


if __name__ == "__main__":
    mcp.run()