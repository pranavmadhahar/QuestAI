from __future__ import annotations

import httpx
import os
from dotenv import load_dotenv

load_dotenv()

BACKEND_URL = "http://localhost:4000"
INTERNAL_SERVICE_TOKEN = os.getenv("INTERNAL_SERVICE_TOKEN")



async def create_note(
    user_id: int,
    title: str,
    content: str
) -> dict:
    """Create a new StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/notes",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
                json={
                    "title": title,
                    "content": content
                }
            )

        response.raise_for_status()
        return response.json()

    except httpx.HTTPStatusError as error:
        return {
            "error": "Notes API returned an HTTP error",
            "status_code": error.response.status_code,
            "response_body": error.response.text
        }

    except httpx.HTTPError as error:
        return {
            "error": "Notes API request failed",
            "details": str(error)
        }


# list notes
async def get_notes(user_id: int) -> dict:
    """Get all StudyQuest notes."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/notes",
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

# get single note

async def get_note(user_id: int, note_id: int) -> dict:
    """Get one StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}",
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

# update note

async def update_note(
    user_id: int,
    note_id: int,
    title: str,
    content: str
) -> dict:
    """Update a StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}",
                headers={
                    "x-internal-service-token": INTERNAL_SERVICE_TOKEN,
                    "x-user-id": str(user_id),
                },
                json={
                    "title": title,
                    "content": content
                }
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }

# delete note

async def delete_note(user_id: int, note_id: int) -> dict:
    """Delete a StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}",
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