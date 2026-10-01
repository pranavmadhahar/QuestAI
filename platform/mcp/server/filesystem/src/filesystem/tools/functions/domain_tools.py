from __future__ import annotations

import httpx

BACKEND_URL = "http://localhost:4000"


async def create_domain(name: str) -> dict:
    """Create a new StudyQuest domain."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/domains",
                json={"name": name}
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def get_domains() -> dict:
    """Get all StudyQuest domains for a user."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/domains"
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def update_domain(old_name: str, new_name: str) -> dict:
    """Update domain name."""

    try:
        domains = await get_domains()

        domain_id = None

        for domain in domains:
            if domain["name"] == old_name:
                domain_id = domain["id"]
                break

        if domain_id is None:
            return {
                "error": f"Domain '{old_name}' not found"
            }

        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{BACKEND_URL}/api/studyquest/domains/{domain_id}",
                json={"name": new_name}
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}


async def delete_domain(name: str) -> dict:
    """Delete domain."""

    try:
        domains = await get_domains()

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
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/domains/{domain_id}"
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPError as error:
        return {"error": str(error)}