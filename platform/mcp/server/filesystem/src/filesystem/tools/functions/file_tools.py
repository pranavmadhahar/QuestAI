from __future__ import annotations

import os
import httpx
import mimetypes

from . import domain_tools
from ..helper import (
    BACKEND_URL,
    resolve_source,
    find_studyquest_file,
    get_internal_service_headers,
    resolve_upload_destination,
)


# Get all files inside a domain
async def get_domain_files(user_id: int, name: str) -> dict:
    """Get all files inside a domain."""

    try:
        domains_response = await domain_tools.get_domains(user_id)

        if "error" in domains_response:
            return domains_response

        domains = domains_response.get("domains", [])

        domain_id = None

        for domain in domains:
            if domain["name"] == name:
                domain_id = domain["id"]
                break

        if domain_id is None:
            return {
                "error": f"Domain '{name}' not found"
            }

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/files",
                headers=get_internal_service_headers(user_id),
                params={"domainId": domain_id},
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }
    except RuntimeError as error:
        return {"error": str(error)}


# Get domain contents
async def get_domain_contents(user_id: int, name: str) -> dict:
    """Get domain, subdomains, and files."""

    try:
        domains_response = await domain_tools.get_domains(user_id)

        if "error" in domains_response:
            return domains_response

        domains = domains_response.get("domains", [])

        domain_id = None

        for domain in domains:
            if domain["name"] == name:
                domain_id = domain["id"]
                break

        if domain_id is None:
            return {
                "error": f"Domain '{name}' not found"
            }

        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/files/contents",
                headers=get_internal_service_headers(user_id),
                params={"domainId": domain_id},
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }
    except RuntimeError as error:
        return {"error": str(error)}

# Copy an existing file into another domain
async def copy_file_to_domain(
    domain_name: str,
    file_name: str,
    user_id: int,
    new_name: str | None = None
) -> dict:
    """Copy a file into a StudyQuest domain."""

    try:
        source = await resolve_source(file_name, user_id)

        domains_response = await domain_tools.get_domains(user_id)

        if "error" in domains_response:
            return domains_response

        domains = domains_response.get("domains", [])

        domain_id = None

        for domain in domains:
            if domain["name"] == domain_name:
                domain_id = domain["id"]
                break

        if domain_id is None:
            return {
                "error": f"Domain '{domain_name}' not found"
            }

        if source["source_type"] == "local":
            source_path = source["path"]
        else:
            source_path = source["file"]["storage_path"]

        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/files/copy",
                headers=get_internal_service_headers(user_id),
                json={
                    "domainId": domain_id,
                    "sourcePath": source_path,
                    "fileName": new_name,
                    "user_id": user_id
                }
            )

        response.raise_for_status()

        return response.json()

    except FileNotFoundError as error:
        return {
            "error": str(error)
        }

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }
    except RuntimeError as error:
        return {"error": str(error)}

# Upload a local file into a domain
async def upload_file(
    user_id: int,
    domain_name: str,
    file_name: str,
    new_name: str | None = None,
    subdomain_name: str | None = None,
) -> dict:
    """Upload a local file into a user's domain or subdomain."""

    try:
        # 1. Resolve and validate the upload destination.
        destination = await resolve_upload_destination(
            user_id,
            domain_name,
            subdomain_name,
        )

        if destination.get("error"):
            return destination

        domain = destination["domain"]
        subdomain = destination["subdomain"]

        # 2. Resolve the source file.
        source = await resolve_source(file_name, user_id)

        if source["source_type"] != "local":
            return {
                "error": "This file is already inside StudyQuest."
            }

        source_path = source["path"]
        upload_name = new_name or os.path.basename(source_path)

        # 3. Prepare the upload destination.
        data = {
            "domainId": str(domain["id"]),
        }

        if subdomain:
            data["subdomainId"] = str(subdomain["id"])

        # 4. Upload using the existing protected Express API.
        with open(source_path, "rb") as file:
            content_type, _ = mimetypes.guess_type(upload_name)
            content_type = content_type or "application/octet-stream"

            files = {
                "file": (
                    upload_name,
                    file,
                    content_type,
                )
            }

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{BACKEND_URL}/api/studyquest/files",
                    headers=get_internal_service_headers(user_id),
                    files=files,
                    data=data,
                )

        response.raise_for_status()

        return response.json()

    except FileNotFoundError as error:
        return {"error": str(error)}

    except httpx.HTTPStatusError as error:
        return {
            "error": (
                f"Upload failed ({error.response.status_code}): "
                f"{error.response.text}"
            )
        }

    except httpx.HTTPError as error:
        return {"error": str(error)}

    except RuntimeError as error:
        return {"error": str(error)}


# Delete a file
async def delete_file(user_id: int, name: str) -> dict:
    """Delete a file from StudyQuest."""

    try:
        file = await find_studyquest_file(name, user_id)

        if file is None:
            return {
                "error": f"StudyQuest file '{name}' not found"
            }

        file_id = file["id"]

        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/files/{file_id}",
                headers=get_internal_service_headers(user_id),
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }
    except RuntimeError as error:
        return {"error": str(error)}


def find_subdomain(subdomains: list, name: str) -> dict | None:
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
