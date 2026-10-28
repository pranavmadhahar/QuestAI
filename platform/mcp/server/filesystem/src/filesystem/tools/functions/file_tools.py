from __future__ import annotations

import os
import httpx
from dotenv import load_dotenv

load_dotenv()

from . import domain_tools
from ..helper import resolve_source, find_studyquest_file


BACKEND_URL = "http://localhost:4000"
INTERNAL_SERVICE_TOKEN = os.getenv("INTERNAL_SERVICE_TOKEN")


# Get all files inside a domain
async def get_domain_files(user_id: int, name: str) -> dict:
    """Get all files inside a domain."""

    try:
        domains = await domain_tools.get_domains()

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
                f"{BACKEND_URL}/api/studyquest/files?domain_id={domain_id}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }


# Get domain contents
async def get_domain_contents(user_id: int, name: str) -> dict:
    """Get domain, subdomains, and files."""

    try:
        domains = await domain_tools.get_domains()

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
                f"{BACKEND_URL}/api/studyquest/files/contents?domain_id={domain_id}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }


# Copy an existing file into another domain
async def copy_file_to_domain(
    domain_name: str,
    file_name: str,
    user_id: int,
    new_name: str | None = None
) -> dict:
    """Copy a file into a StudyQuest domain."""

    try:
        source = await resolve_source(file_name)

        domains = await domain_tools.get_domains(user_id)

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
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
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


# Upload a local file into a domain
async def upload_file(
    user_id: int,
    domain_name: str,
    file_name: str,
    new_name: str | None = None
) -> dict:
    """Upload a local file to a StudyQuest domain."""

    try:
        source = await resolve_source(file_name)

        if source["source_type"] != "local":
            return {
                "error": "File is already inside StudyQuest"
            }

        source_path = source["path"]

        domains = await domain_tools.get_domains(user_id)

        domain_id = None

        for domain in domains:
            if domain["name"] == domain_name:
                domain_id = domain["id"]
                break

        if domain_id is None:
            return {
                "error": f"Domain '{domain_name}' not found"
            }

        upload_name = new_name or file_name

        with open(source_path, "rb") as file:

            files = {
                "file": (
                    upload_name,
                    file,
                    "application/octet-stream"
                )
            }

            data = {
                "domainId": str(domain_id)
            }

            async with httpx.AsyncClient() as client:
                response = await client.post(
                    f"{BACKEND_URL}/api/studyquest/files/upload",
                    headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                    },
                    files=files,
                    data=data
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


# Delete a file
async def delete_file(user_id: int, name: str) -> dict:
    """Delete a file from StudyQuest."""

    try:
        file = await find_studyquest_file(name)

        if file is None:
            return {
                "error": f"StudyQuest file '{name}' not found"
            }

        file_id = file["id"]

        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/files/{file_id}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }