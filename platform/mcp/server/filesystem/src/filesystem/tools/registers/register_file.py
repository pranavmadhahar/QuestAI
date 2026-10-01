from fastmcp import FastMCP

from ..functions import file_tools


def register_file_tools(mcp: FastMCP):

    @mcp.tool
    async def get_domain_files(name: str) -> dict:
        return await file_tools.get_domain_files(name)

    @mcp.tool
    async def get_domain_contents(name: str) -> dict:
        return await file_tools.get_domain_contents(name)

    @mcp.tool
    async def copy_file_to_domain(
        domain_name: str,
        file_name: str,
        new_name: str | None = None
    ) -> dict:
        return await file_tools.copy_file_to_domain(
            domain_name,
            file_name,
            new_name
        )

    @mcp.tool
    async def upload_file(
        domain_name: str,
        file_name: str,
        new_name: str | None = None
    ) -> dict:
        return await file_tools.upload_file(
            domain_name,
            file_name,
            new_name
        )

    @mcp.tool
    async def delete_file(name: str) -> dict:
        return await file_tools.delete_file(name)