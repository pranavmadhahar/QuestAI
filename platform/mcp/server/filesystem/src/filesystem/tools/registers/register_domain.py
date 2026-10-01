from fastmcp import FastMCP

from ..functions import domain_tools


def register_domain_tools(mcp: FastMCP):

    @mcp.tool
    async def create_domain(name: str) -> dict:
        return await domain_tools.create_domain(name)

    @mcp.tool
    async def get_domains() -> dict:
        return await domain_tools.get_domains()

    @mcp.tool
    async def update_domain(
        old_name: str,
        new_name: str
    ) -> dict:
        return await domain_tools.update_domain(
            old_name,
            new_name
        )

    @mcp.tool
    async def delete_domain(name: str) -> dict:
        return await domain_tools.delete_domain(name)