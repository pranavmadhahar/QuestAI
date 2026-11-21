"""Expose authenticated wrappers for filesystem MCP operations."""

from langchain.tools import tool, ToolRuntime

from workflows.runtime_context import StudyQuestContext
from tool_registry.tool_sets import (
    filesystem_tools as filesystem_mcp_tools,
)


# Find the existing MCP tools once.
filesystem_tool_by_name = {
    tool.name: tool for tool in filesystem_mcp_tools
}


# Resolve the raw MCP tools used by the authenticated wrappers.
create_domain_mcp_tool = filesystem_tool_by_name[
    "filesystem_create_domain"
]
create_subdomain_mcp_tool = filesystem_tool_by_name[
    "filesystem_create_subdomain"
]
get_domains_mcp_tool = filesystem_tool_by_name[
    "filesystem_get_domains"
]
update_domain_mcp_tool = filesystem_tool_by_name[
    "filesystem_update_domain"
]
delete_domain_mcp_tool = filesystem_tool_by_name[
    "filesystem_delete_domain"
]
get_domain_tree_mcp_tool = filesystem_tool_by_name[
    "filesystem_get_domain_tree"
]

update_subdomain_mcp_tool = filesystem_tool_by_name[
    "filesystem_update_subdomain"
]

delete_subdomain_mcp_tool = filesystem_tool_by_name[
    "filesystem_delete_subdomain"
]

create_note_mcp_tool = filesystem_tool_by_name[
    "filesystem_create_note"
]

update_note_mcp_tool = filesystem_tool_by_name[
    "filesystem_update_note"
]

get_note_mcp_tool = filesystem_tool_by_name[
    "filesystem_get_note"
]

get_notes_mcp_tool = filesystem_tool_by_name[
    "filesystem_get_notes"
]

download_note_mcp_tool = filesystem_tool_by_name[
    "filesystem_download_note"
]

delete_note_mcp_tool = filesystem_tool_by_name[
    "filesystem_delete_note"
]

upload_note_mcp_tool = filesystem_tool_by_name[
    "filesystem_upload_note"
]

get_domain_files_mcp_tool = filesystem_tool_by_name[
    "filesystem_get_domain_files"
]

get_domain_contents_mcp_tool = filesystem_tool_by_name[
    "filesystem_get_domain_contents"
]

copy_file_to_domain_mcp_tool = filesystem_tool_by_name[
    "filesystem_copy_file_to_domain"
]

upload_file_mcp_tool = filesystem_tool_by_name[
    "filesystem_upload_file"
]

delete_file_mcp_tool = filesystem_tool_by_name[
    "filesystem_delete_file"
]



def get_authenticated_user_id(
    runtime: ToolRuntime[StudyQuestContext],
) -> int | None:
    """Get the authenticated user's ID from runtime context."""
    return runtime.context.user_id


@tool
async def create_domain(
    name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Create a domain for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage domains."}

    return await create_domain_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
    })


@tool
async def create_subdomain(
    name: str,
    domain_id: int,
    runtime: ToolRuntime[StudyQuestContext],
    parent_id: int | None = None,
) -> dict:
    """Create a root or nested subdomain for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage domains."}

    return await create_subdomain_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
        "domain_id": domain_id,
        "parent_id": parent_id,
    })


@tool
async def get_domains(
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Get domains belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to access domains."}

    return await get_domains_mcp_tool.ainvoke({
        "user_id": user_id,
    })


@tool
async def update_domain(
    old_name: str,
    new_name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Rename a domain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage domains."}

    return await update_domain_mcp_tool.ainvoke({
        "user_id": user_id,
        "old_name": old_name,
        "new_name": new_name,
    })


@tool
async def delete_domain(
    name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Delete a domain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage domains."}

    return await delete_domain_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
    })


@tool
async def update_subdomain(
    old_name: str,
    new_name: str,
    domain_name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Rename a subdomain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage domains."}

    return await update_subdomain_mcp_tool.ainvoke({
        "user_id": user_id,
        "old_name": old_name,
        "new_name": new_name,
        "domain_name": domain_name,
    })


@tool
async def delete_subdomain(
    domain_name: str,
    name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Delete a subdomain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage domains."}

    return await delete_subdomain_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
        "domain_name": domain_name,
    })


@tool
async def get_domain_tree(
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Get domains, nested subdomains, and files for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to access domains."}

    return await get_domain_tree_mcp_tool.ainvoke({
        "user_id": user_id,
    })



@tool
async def create_note(
    title: str,
    content: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Create a note with a title and content for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage notes."}

    return await create_note_mcp_tool.ainvoke({
        "user_id": user_id,
        "title": title,
        "content": content,
    })


@tool
async def update_note(
    note_id: int,
    title: str,
    content: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Update a note with a title and content for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage notes."}

    return await update_note_mcp_tool.ainvoke({
        "user_id": user_id,
        "note_id": note_id,
        "title": title,
        "content": content,
    })


@tool
async def get_notes(
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """List all notes belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage notes."}

    return await get_notes_mcp_tool.ainvoke({
        "user_id": user_id,
    })


@tool
async def get_note(
    note_id: int,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Retrieve a specific note by its ID for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage notes."}

    return await get_note_mcp_tool.ainvoke({
        "user_id": user_id,
        "note_id": note_id,
    })


@tool
async def delete_note(
    note_id: int,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Delete a specific note by its ID for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage notes."}

    return await delete_note_mcp_tool.ainvoke({
        "user_id": user_id,
        "note_id": note_id,
    })

@tool
async def upload_note(
    note_id: int,
    domain_name: str,
    runtime: ToolRuntime[StudyQuestContext],
    subdomain_name: str | None = None, 
) -> dict:
    """Upload a specific note into the authenticated user's domain."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage notes."}

    return await upload_note_mcp_tool.ainvoke({
        "user_id": user_id,
        "note_id": note_id,
        "domain_name": domain_name,
        "subdomain_name": subdomain_name
    })


@tool
async def download_note(
    note_id: int,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Prepare a PDF download for a note belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to download notes."}

    return await download_note_mcp_tool.ainvoke({
        "user_id": user_id,
        "note_id": note_id,
    })


# Files
@tool
async def get_domain_files(
    name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Get files inside a domain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to access files."}

    return await get_domain_files_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
    })


@tool
async def get_domain_contents(
    name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Get domain, subdomains, and files for the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to access files."}

    return await get_domain_contents_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
    })


@tool
async def copy_file_to_domain(
    domain_name: str,
    file_name: str,
    runtime: ToolRuntime[StudyQuestContext],
    new_name: str | None = None,
) -> dict:
    """Copy an existing file into a domain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to manage files."}

    return await copy_file_to_domain_mcp_tool.ainvoke({
        "user_id": user_id,
        "domain_name": domain_name,
        "file_name": file_name,
        "new_name": new_name,
    })


@tool
async def upload_file(
    domain_name: str,
    file_name: str,
    runtime: ToolRuntime[StudyQuestContext],
    new_name: str | None = None,
    subdomain_name: str | None = None,
) -> dict:
    """Upload a local file into a domain or nested subdomain belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to upload files."}

    return await upload_file_mcp_tool.ainvoke({
        "user_id": user_id,
        "domain_name": domain_name,
        "file_name": file_name,
        "new_name": new_name,
        "subdomain_name": subdomain_name,
    })


@tool
async def delete_file(
    name: str,
    runtime: ToolRuntime[StudyQuestContext],
) -> dict:
    """Delete a file belonging to the authenticated user."""

    user_id = get_authenticated_user_id(runtime)

    if user_id is None:
        return {"error": "Authentication is required to delete files."}

    return await delete_file_mcp_tool.ainvoke({
        "user_id": user_id,
        "name": name,
    })



# Expose filesystem operations to the main agent.
filesystem_wrapper_tools = [
    create_domain,
    create_subdomain,
    get_domains,
    update_domain,
    delete_domain,
    get_domain_tree,
    update_subdomain,
    delete_subdomain,
    create_note,
    update_note,
    get_notes,
    get_note,
    delete_note,
    upload_note,
    download_note,
    get_domain_files,
    get_domain_contents,
    copy_file_to_domain,
    upload_file,
    delete_file,
]