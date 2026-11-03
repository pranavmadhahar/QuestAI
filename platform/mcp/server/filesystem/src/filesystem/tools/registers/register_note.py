from fastmcp import FastMCP

from ..functions import note_tools
import sys

def register_note_tools(mcp: FastMCP):
    print("Registering note tools...", file=sys.stderr)
    print("note_tools module:", note_tools, file=sys.stderr)
    print("upload_note function:", note_tools.upload_note, file=sys.stderr)

    @mcp.tool
    async def create_note(
        user_id: int,
        title: str,
        content: str
    ) -> dict:
        return await note_tools.create_note(
            user_id,
            title,
            content
        )

    @mcp.tool
    async def get_notes(user_id: int) -> dict:
        return await note_tools.get_notes(user_id)

    @mcp.tool
    async def get_note(user_id: int, note_id: int) -> dict:
        return await note_tools.get_note(user_id, note_id)

    @mcp.tool
    async def update_note(
        user_id: int,
        note_id: int,
        title: str,
        content: str
    ) -> dict:
        return await note_tools.update_note(
            user_id,
            note_id,
            title,
            content
        )

    @mcp.tool
    async def delete_note(user_id: int, note_id: int) -> dict:
        return await note_tools.delete_note(user_id, note_id)

    @mcp.tool
    async def upload_note(user_id: int, note_id: int, domain_name: str, subdomain_name: str | None = None,) -> dict:
        return await note_tools.upload_note(user_id, note_id, domain_name, subdomain_name)


    @mcp.tool
    async def download_note(user_id: int, note_id: int) -> dict:
        """Generate a PDF for an existing StudyQuest note."""
        return await note_tools.download_note(user_id, note_id)