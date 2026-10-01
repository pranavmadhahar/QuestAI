import os
from pathlib import Path

import httpx


BACKEND_URL = "http://localhost:5000"

# Only these locations are exposed to the filesystem MCP.
ALLOWED_LOCATIONS = [
    Path.home() / "Downloads",
    Path.home() / "Documents",
]


async def find_studyquest_file(file_name: str) -> dict | None:
    """Find a file already registered in StudyQuest."""

    async with httpx.AsyncClient() as client:
        response = await client.get(
            f"{BACKEND_URL}/api/studyquest/files/search",
            params={"name": file_name}
        )

    response.raise_for_status()

    result = response.json()

    if not result:
        return None

    return result


def find_local_file(file_name: str) -> str | None:
    """Find a file in the allowed local filesystem locations."""

    for location in ALLOWED_LOCATIONS:

        if not location.exists():
            continue

        for root, _, files in os.walk(location):

            if file_name in files:
                return str(Path(root) / file_name)

    return None


async def resolve_source(file_name: str) -> dict:
    """
    Resolve a file from either StudyQuest or the local filesystem.
    """

    # Search StudyQuest first
    studyquest_file = await find_studyquest_file(file_name)

    if studyquest_file:
        return {
            "source_type": "studyquest",
            "file": studyquest_file
        }

    # Search local filesystem
    local_file = find_local_file(file_name)

    if local_file:
        return {
            "source_type": "local",
            "path": local_file
        }

    raise FileNotFoundError(
        f"File '{file_name}' not found"
    )