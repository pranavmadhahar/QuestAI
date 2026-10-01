import httpx


BACKEND_URL = "http://localhost:4000"


# create note
async def create_note(
    title: str,
    content: str
) -> dict:
    """Create a new StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/notes",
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

# list notes

async def get_notes() -> dict:
    """Get all StudyQuest notes."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/notes"
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }

# get single note

async def get_note(note_id: int) -> dict:
    """Get one StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}"
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }

# update note

async def update_note(
    note_id: int,
    title: str,
    content: str
) -> dict:
    """Update a StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.patch(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}",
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

async def delete_note(note_id: int) -> dict:
    """Delete a StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}"
            )

        response.raise_for_status()

        return response.json()

    except httpx.HTTPError as error:
        return {
            "error": str(error)
        }