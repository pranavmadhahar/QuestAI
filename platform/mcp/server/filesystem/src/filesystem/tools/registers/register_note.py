from fastmcp import FastMCP

from ..functions import note_tools


def register_note_tools(mcp: FastMCP):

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
