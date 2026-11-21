"""Provide shared configuration and file-resolution helpers for the filesystem MCP server."""

import os
from pathlib import Path

import httpx
from dotenv import load_dotenv

# Resolve the MCP project directory and load local development settings.
MCP_DIR = Path(__file__).resolve().parents[5]

load_dotenv(MCP_DIR / ".env")

# Use the backend's Docker Compose service URL in deployment.
BACKEND_URL = os.getenv(
    "BACKEND_URL",
    "http://localhost:4000",
).rstrip("/")


# Only these locations are exposed to the filesystem MCP.
ALLOWED_LOCATIONS = [
    Path.home() / "Downloads",
    Path.home() / "Documents",
]


def get_internal_service_headers(user_id: int) -> dict[str, str]:
    """Build authentication headers for internal backend requests."""

    token = os.getenv("INTERNAL_SERVICE_TOKEN")

    if not token:
        raise RuntimeError("INTERNAL_SERVICE_TOKEN is not configured.")

    return {
        "x-internal-service-token": token,
        "x-user-id": str(user_id),
    }


async def find_studyquest_file(
    file_name: str,
    user_id: int,
) -> dict | None:
    """Find a user's uploaded StudyQuest file by name."""

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{BACKEND_URL}/api/studyquest/files/search",
            params={"name": file_name},
            headers=get_internal_service_headers(user_id),
        )

    response.raise_for_status()
    result = response.json()

    return result.get("file")


def find_local_file(file_name: str) -> str | None:
    """Find a file in the allowed local filesystem locations."""

    for location in ALLOWED_LOCATIONS:

        if not location.exists():
            continue

        for root, _, files in os.walk(location):

            if file_name in files:
                candidate = (Path(root) / file_name).resolve()

                try:
                    candidate.relative_to(location.resolve())
                    return str(candidate)
                except ValueError:
                    continue

    return None


async def resolve_source(file_name: str, user_id: int) -> dict:
    """Resolve a requested file from StudyQuest storage or allowed local directories."""

    path = Path(file_name).expanduser()

    # First, check whether the supplied path is already a local file.
    if path.is_file():
        resolved_path = path.resolve()

        # Explicit paths must remain inside an allowed directory.
        for location in ALLOWED_LOCATIONS:
            try:
                resolved_path.relative_to(location.resolve())
                return {
                    "source_type": "local",
                    "path": str(resolved_path),
                }
            except ValueError:
                continue

        raise PermissionError(
            "The requested file is outside the allowed local directories."
        )

    # Otherwise, check the user's StudyQuest files.
    studyquest_file = await find_studyquest_file(file_name, user_id)

    if studyquest_file:
        return {
            "source_type": "studyquest",
            "file": studyquest_file,
        }

    # Finally, search the allowed local directories.
    local_file = find_local_file(file_name)

    if local_file:
        return {"source_type": "local", "path": local_file}

    raise FileNotFoundError(f"File '{file_name}' not found")


def find_subdomain(
    subdomains: list[dict],
    name: str,
) -> dict | None:
    """Find a subdomain by name within a nested subdomain hierarchy."""

    for subdomain in subdomains:
        if subdomain["name"] == name:
            return subdomain

        result = find_subdomain(
            subdomain.get("subdomains", []),
            name,
        )

        if result:
            return result

    return None


async def resolve_upload_destination(
    user_id: int,
    domain_name: str,
    subdomain_name: str | None = None,
) -> dict:
    """Validate and resolve a domain and optional subdomain."""

    from .functions import domain_tools

    domains_response = await domain_tools.get_domains(user_id)

    if domains_response.get("error"):
        return domains_response

    domains = domains_response.get("domains", [])

    if not domains:
        return {"error": "No domains found. Please create a domain first."}

    domain = next(
        (item for item in domains if item["name"] == domain_name),
        None,
    )

    if not domain:
        available = ", ".join(item["name"] for item in domains)
        return {
            "error": (
                f"Domain '{domain_name}' does not exist. "
                f"Available domains: {available}"
            )
        }

    subdomain = None

    if subdomain_name:
        tree = await domain_tools.get_domain_tree(user_id)

        if tree.get("error"):
            return tree

        target_domain = next(
            (
                item for item in tree.get("domains", [])
                if item["id"] == domain["id"]
            ),
            None,
        )

        if not target_domain:
            return {"error": f"Could not retrieve domain '{domain_name}'."}

        subdomain = find_subdomain(
            target_domain.get("subdomains", []),
            subdomain_name,
        )

        if not subdomain:
            return {
                "error": (
                    f"Subdomain '{subdomain_name}' does not exist "
                    f"inside domain '{domain_name}'."
                )
            }

    return {
        "domain": domain,
        "subdomain": subdomain,
    }