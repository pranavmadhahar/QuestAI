
from __future__ import annotations

import httpx

from ..helper import BACKEND_URL, get_internal_service_headers


async def create_domain(user_id: int, name: str) -> dict:
    """Create a new StudyQuest domain."""

    try:
        headers = get_internal_service_headers(user_id)
    except RuntimeError as error:
        return {"error": str(error)}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/domains",
                headers=headers,
                json={"name": name},
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}

async def create_subdomain(user_id: int, name: str, domain_id: int, parent_id: int | None = None, ) -> dict:
    """Create a new StudyQuest subdomain."""

    try:
        headers = get_internal_service_headers(user_id)
    except RuntimeError as error:
        return {"error": str(error)}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/domains/{domain_id}/subdomains",
                headers=headers,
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

    try:
        headers = get_internal_service_headers(user_id)
    except RuntimeError as error:
        return {"error": str(error)}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/domains",
                headers=headers,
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

    domains_response = await get_domains(user_id)

    if "error" in domains_response:
        return domains_response

    headers = get_internal_service_headers(user_id)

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
                headers=headers,
                json={"name": new_name},
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def delete_domain(user_id: int, name: str) -> dict:
    """Delete a domain belonging to a user."""

    domains_response = await get_domains(user_id)

    if "error" in domains_response:
        return domains_response

    headers = get_internal_service_headers(user_id)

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
                headers=headers,
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def get_domain_tree(user_id: int) -> dict:
    """Get a user's domains, nested subdomains, and files."""

    try:
        headers = get_internal_service_headers(user_id)
    except RuntimeError as error:
        return {"error": str(error)}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/domains/tree",
                headers=headers,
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

    tree_response = await get_domain_tree(user_id)

    if "error" in tree_response:
        return tree_response

    headers = get_internal_service_headers(user_id)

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
                headers=headers,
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

    tree_response = await get_domain_tree(user_id)

    if "error" in tree_response:
        return tree_response

    headers = get_internal_service_headers(user_id)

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
                headers=headers,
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
