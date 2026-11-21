"""Register domain and subdomain management tools with the filesystem MCP server."""

from fastmcp import FastMCP

from ..functions import domain_tools


def register_domain_tools(mcp: FastMCP):
    """Register domain and subdomain operations as MCP tools."""

    @mcp.tool
    async def create_domain(user_id: int, name: str) -> dict:
        """Create a domain for the user."""

        return await domain_tools.create_domain(user_id, name)

    @mcp.tool
    async def create_subdomain(user_id: int, name: str, domain_id: int, parent_id: int | None = None,) -> dict:
        """Create a subdomain within an existing domain."""

        return await domain_tools.create_subdomain(user_id, name, domain_id, parent_id)

    @mcp.tool
    async def get_domains(user_id: int) -> dict:
        """Get domains belonging to the current user."""

        return await domain_tools.get_domains(user_id)

    @mcp.tool
    async def update_domain(
        old_name: str,
        new_name: str,
        user_id: int,
    ) -> dict:
        """Rename an existing domain."""

        return await domain_tools.update_domain(
            old_name,
            new_name,
            user_id,
        )

    @mcp.tool
    async def update_subdomain(
        old_name: str,
        new_name: str,
        user_id: int,
        domain_name: str,
    ) -> dict:
        """Rename a subdomain within a domain."""

        return await domain_tools.update_subdomain(
            user_id=user_id,
            domain_name=domain_name,
            old_name=old_name,
            new_name=new_name,
        )

    @mcp.tool
    async def delete_domain(user_id: int, name: str) -> dict:
        """Delete a domain belonging to the user."""

        return await domain_tools.delete_domain(user_id, name)

    @mcp.tool
    async def delete_subdomain(user_id: int, name: str, domain_name: str) -> dict:
        """Delete a subdomain within a domain."""

        return await domain_tools.delete_subdomain(user_id, name, domain_name)

    @mcp.tool
    async def get_domain_tree(user_id: int) -> dict:
        """Get domains, nested subdomains, and files for a user."""

        return await domain_tools.get_domain_tree(user_id)