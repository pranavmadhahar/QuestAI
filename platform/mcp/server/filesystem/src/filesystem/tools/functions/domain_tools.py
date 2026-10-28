
from __future__ import annotations

import os
import httpx
from dotenv import load_dotenv

load_dotenv()

BACKEND_URL = "http://localhost:4000"
INTERNAL_SERVICE_TOKEN = os.getenv("INTERNAL_SERVICE_TOKEN")



async def create_domain(user_id: int, name: str) -> dict:
    """Create a new StudyQuest domain."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/domains",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
                json={"name": name},
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}

async def create_subdomain(user_id: int, name: str, domain_id: int, parent_id: int | None = None, ) -> dict:
    """Create a new StudyQuest subdomain."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/domains/{domain_id}/subdomains",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
                json={
                    "name": name,
                    "parentId": parent_id,
                },
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def get_domains(user_id: int) -> dict:
    """Get domains belonging to a user."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/domains",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def update_domain(
    user_id: int,
    old_name: str,
    new_name: str,
) -> dict:
    """Update a domain belonging to a user."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}

    domains_response = await get_domains(user_id)

    if "error" in domains_response:
        return domains_response

    domain_id = next(
        (
            domain["id"]
            for domain in domains_response["domains"]
            if domain["name"] == old_name
        ),
        None,
    )

    if domain_id is None:
        return {"error": f"Domain '{old_name}' not found"}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{BACKEND_URL}/api/studyquest/domains/{domain_id}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
                json={"name": new_name},
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def delete_domain(user_id: int, name: str) -> dict:
    """Delete a domain belonging to a user."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}

    domains_response = await get_domains(user_id)

    if "error" in domains_response:
        return domains_response

    domain_id = next(
        (
            domain["id"]
            for domain in domains_response["domains"]
            if domain["name"] == name
        ),
        None,
    )

    if domain_id is None:
        return {"error": f"Domain '{name}' not found"}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/domains/{domain_id}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def get_domain_tree(user_id: int) -> dict:
    """Get a user's domains, nested subdomains, and files."""
    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/domains/tree",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def update_subdomain(
    user_id: int,
    domain_name: str,
    old_name: str,
    new_name: str,
) -> dict:
    """Rename a subdomain belonging to a user."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}

    tree_response = await get_domain_tree(user_id)

    if "error" in tree_response:
        return tree_response

    domain = next(
        (
            domain
            for domain in tree_response["domains"]
            if domain["name"] == domain_name
        ),
        None,
    )

    if domain is None:
        return {"error": f"Domain '{domain_name}' not found"}

    def find_subdomain(subdomains: list[dict]) -> dict | None:
        for subdomain in subdomains:
            if subdomain["name"] == old_name:
                return subdomain

            found = find_subdomain(subdomain.get("subdomains", []))
            if found is not None:
                return found

        return None

    subdomain = find_subdomain(domain.get("subdomains", []))

    if subdomain is None:
        return {
            "error": f"Subdomain '{old_name}' not found in domain '{domain_name}'"
        }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{BACKEND_URL}/api/studyquest/domains/"
                f"{domain['id']}/subdomains/{subdomain['id']}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
                json={"name": new_name},
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPStatusError as error:
        return {
            "error": str(error),
            "status_code": error.response.status_code,
            "response_body": error.response.text,
        }
    except httpx.HTTPError as error:
        return {"error": str(error)}



async def delete_subdomain(
    user_id: int,
    domain_name: str,
    name: str,
) -> dict:
    """Delete a subdomain belonging to a user."""

    if not INTERNAL_SERVICE_TOKEN:
        return {"error": "INTERNAL_SERVICE_TOKEN is not configured"}

    tree_response = await get_domain_tree(user_id)

    if "error" in tree_response:
        return tree_response

    domain = next(
        (
            domain
            for domain in tree_response["domains"]
            if domain["name"] == domain_name
        ),
        None,
    )

    if domain is None:
        return {"error": f"Domain '{domain_name}' not found"}

    def find_subdomain(subdomains: list[dict]) -> dict | None:
        for subdomain in subdomains:
            if subdomain["name"] == name:
                return subdomain

            found = find_subdomain(subdomain.get("subdomains", []))
            if found is not None:
                return found

        return None

    subdomain = find_subdomain(domain.get("subdomains", []))

    if subdomain is None:
        return {
            "error": f"Subdomain '{name}' not found in domain '{domain_name}'"
        }

    try:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/domains/"
                f"{domain['id']}/subdomains/{subdomain['id']}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
            )

        response.raise_for_status()

        if response.status_code == 204:
            return {"success": True, "message": f"Subdomain '{name}' deleted"}

        return response.json()

    except httpx.HTTPStatusError as error:
        return {
            "error": str(error),
            "status_code": error.response.status_code,
            "response_body": error.response.text,
        }
    except httpx.HTTPError as error:
        return {"error": str(error)}
