"""Register note-management tools with the filesystem MCP server."""

from fastmcp import FastMCP

from ..functions import note_tools
import sys

def register_note_tools(mcp: FastMCP) -> None:
    """Register note operations as MCP tools."""

    @mcp.tool
    async def create_note(
        user_id: int,
        title: str,
        content: str
    ) -> dict:
        """Create a new personal note."""

        return await note_tools.create_note(
            user_id,
            title,
            content
        )

    @mcp.tool
    async def get_notes(user_id: int) -> dict:
        """Retrieve all personal notes belonging to the user."""

        return await note_tools.get_notes(user_id)

    @mcp.tool
    async def get_note(user_id: int, note_id: int) -> dict:
        """Retrieve a specific personal note."""

        return await note_tools.get_note(user_id, note_id)

    @mcp.tool
    async def update_note(
        user_id: int,
        note_id: int,
        title: str,
        content: str
    ) -> dict:
        """Update an existing personal note."""

        return await note_tools.update_note(
            user_id,
            note_id,
            title,
            content
        )

    @mcp.tool
    async def delete_note(user_id: int, note_id: int) -> dict:
        """Delete an existing personal note."""

        return await note_tools.delete_note(user_id, note_id)

    @mcp.tool
    async def upload_note(
        user_id: int,
        note_id: int,
        domain_name: str,
        subdomain_name: str | None = None,
    ) -> dict:
        """Convert an existing note into Markdown and upload it to a domain."""

        return await note_tools.upload_note(user_id, note_id, domain_name, subdomain_name)


    @mcp.tool
    async def download_note(user_id: int, note_id: int) -> dict:
        """Generate a PDF for an existing StudyQuest note."""

        return await note_tools.download_note(user_id, note_id)