
from fastmcp import FastMCP

from ..functions import file_tools


def register_file_tools(mcp: FastMCP):

    @mcp.tool
    async def get_domain_files(user_id: int, name: str) -> dict:
        return await file_tools.get_domain_files(user_id, name)

    @mcp.tool
    async def get_domain_contents(user_id: int, name: str) -> dict:
        return await file_tools.get_domain_contents(user_id, name)

    @mcp.tool
    async def copy_file_to_domain(
        user_id: int,
        domain_name: str,
        file_name: str,
        new_name: str | None = None,
    ) -> dict:
        return await file_tools.copy_file_to_domain(
            domain_name=domain_name,
            file_name=file_name,
            user_id=user_id,
            new_name=new_name,
        )

    @mcp.tool
    async def upload_file(
        user_id: int,
        domain_name: str,
        file_name: str,
        new_name: str | None = None,
        subdomain_name: str | None = None,
    ) -> dict:
        return await file_tools.upload_file(
            user_id=user_id,
            domain_name=domain_name,
            file_name=file_name,
            new_name=new_name,
            subdomain_name=subdomain_name,
        )

    @mcp.tool
    async def delete_file(user_id: int, name: str) -> dict:
        return await file_tools.delete_file(user_id, name)
