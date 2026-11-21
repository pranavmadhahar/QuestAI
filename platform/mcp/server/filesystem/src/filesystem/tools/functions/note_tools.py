"""Provide note-management, PDF-download, and note-upload operations."""

from __future__ import annotations

import io
import sys

import httpx

from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import (
    Paragraph,
    SimpleDocTemplate,
    Spacer,
)
from xml.sax.saxutils import escape

from ..helper import (
    BACKEND_URL,
    get_internal_service_headers,
    resolve_upload_destination,
)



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
                headers=get_internal_service_headers(user_id),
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
    except RuntimeError as error:
        return {"error": str(error)}


# Retrieve all notes belonging to the user.
async def get_notes(user_id: int) -> dict:
    """Get all StudyQuest notes."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/notes",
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


# Retrieve a specific note belonging to the user.
async def get_note(user_id: int, note_id: int) -> dict:
    """Get one StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}",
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



async def download_note(user_id: int, note_id: int) -> dict:
    """Generate a PDF for an existing StudyQuest note."""

    try:
        # 1. Retrieve the note belonging to this user.
        note_response = await get_note(user_id, note_id)

        if note_response.get("error"):
            return note_response

        note = note_response.get("note", {})

        title = note.get("title")
        content = note.get("content")

        if not isinstance(title, str) or not title.strip():
            return {"error": "The requested note has no valid title."}

        if not isinstance(content, str) or not content.strip():
            return {"error": "The requested note has no content."}

        # 2. Create a PDF in memory.
        pdf_buffer = io.BytesIO()

        document = SimpleDocTemplate(
            pdf_buffer,
            pagesize=A4,
            rightMargin=inch,
            leftMargin=inch,
            topMargin=inch,
            bottomMargin=inch,
        )

        styles = getSampleStyleSheet()

        story = [
            Paragraph(escape(title.strip()), styles["Title"]),
            Spacer(1, 0.25 * inch),
            Paragraph(
                escape(content).replace("\n", "<br/>"),
                styles["BodyText"],
            ),
        ]

        document.build(story)

        # 3. Retrieve the generated PDF bytes.
        pdf_buffer.seek(0)
        pdf_bytes = pdf_buffer.getvalue()

        # 4. Upload the PDF to Express for temporary storage.
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{BACKEND_URL}/api/studyquest/notes/downloads",
                headers={
                    **get_internal_service_headers(user_id),
                    "Content-Type": "application/pdf",
                    "x-file-name": f"note-{note_id}.pdf",
                },
                content=pdf_bytes,
            )

        response.raise_for_status()

        download = response.json()

        # 5. Return only the download reference to the agent.
        return {
            "success": True,
            "download_id": download["downloadId"],
            "filename": download["filename"],
        }

    except httpx.HTTPError:
        print(
            f"Failed to upload PDF for note {note_id} to Express.",
            file=sys.stderr,
        )
        return {"error": "Unable to prepare the note download."}

    except RuntimeError as error:
        return {"error": str(error)}

    except Exception:
        print(
            f"Failed to generate PDF for note {note_id}",
            file=sys.stderr,
        )
        return {"error": "Unable to generate the note PDF."}


# Update an existing note.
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
                headers=get_internal_service_headers(user_id),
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
    except RuntimeError as error:
        return {"error": str(error)}

# Delete an existing note.
async def delete_note(user_id: int, note_id: int) -> dict:
    """Delete a StudyQuest note."""

    try:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{BACKEND_URL}/api/studyquest/notes/{note_id}",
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

async def upload_note(
    user_id: int,
    note_id: int,
    domain_name: str,
    subdomain_name: str | None = None,
) -> dict:
    """Convert an existing note into Markdown and upload it to a domain."""

    try:
        # 1. Fetch the requested note.

        note_response = await get_note(user_id, note_id)
        note = note_response.get("note", {})

        print(note_response, file=sys.stderr)

        if note_response.get("error"):
            return note_response

        # 2. Extract note details.
        title = note.get("title")
        content = note.get("content")

        if not isinstance(title, str) or not title.strip():
            return {"error": "The requested note has no valid title."}

        if not isinstance(content, str) or not content.strip():
            return {"error": "The requested note has no content to upload."}

        # 3. Resolve and validate the upload destination.
        destination = await resolve_upload_destination(
            user_id,
            domain_name,
            subdomain_name,
        )

        if destination.get("error"):
            return destination

        domain = destination["domain"]
        subdomain = destination["subdomain"]

        # 4. Convert the note into Markdown in memory.
        markdown_content = f"# {title.strip()}\n\n{content}"

        file_data = io.BytesIO(
            markdown_content.encode("utf-8")
        )

        # 5. Prepare the upload destination.
        data = {
            "domainId": str(domain["id"]),
        }

        if subdomain:
            data["subdomainId"] = str(subdomain["id"])

        # 6. Upload through the existing Express API.
        file_name = f"note-{note_id}.md"

        files = {
            "file": (
                file_name,
                file_data,
                "text/markdown",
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