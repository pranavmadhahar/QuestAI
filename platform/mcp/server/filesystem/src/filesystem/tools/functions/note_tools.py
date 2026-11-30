"""Provide note-management, PDF-download, and note-upload operations."""

from __future__ import annotations

import io
import sys
from html.parser import HTMLParser
from urllib.parse import urlparse
from xml.sax.saxutils import escape

import httpx
import markdown

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import (
    ParagraphStyle,
    getSampleStyleSheet,
)
from reportlab.lib.units import inch
from reportlab.platypus import (
    HRFlowable,
    Paragraph,
    Preformatted,
    SimpleDocTemplate,
    Spacer,
    Table,
    TableStyle,
)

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





class MarkdownHtmlTreeParser(HTMLParser):
    """Build a simple tree from Markdown-generated HTML."""

    VOID_TAGS = {
        "area", "base", "br", "col", "embed", "hr",
        "img", "input", "link", "meta", "param", "source",
        "track", "wbr",
    }

    def __init__(self):
        super().__init__(convert_charrefs=True)

        self.root = {
            "tag": "root",
            "attrs": {},
            "children": [],
        }
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = {
            "tag": tag,
            "attrs": dict(attrs),
            "children": [],
        }

        self.stack[-1]["children"].append(node)

        if tag not in self.VOID_TAGS:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, 0, -1):
            if self.stack[index]["tag"] == tag:
                del self.stack[index:]
                break

    def handle_startendtag(self, tag, attrs):
        self.handle_starttag(tag, attrs)

        if tag not in self.VOID_TAGS:
            self.handle_endtag(tag)

    def handle_data(self, data):
        self.stack[-1]["children"].append(data)


def _render_inline(children):
    """Convert inline HTML elements into ReportLab paragraph markup."""

    rendered = []

    for child in children:
        if isinstance(child, str):
            rendered.append(escape(child))
            continue

        tag = child["tag"]
        attrs = child["attrs"]
        content = _render_inline(child["children"])

        wrappers = {
            "strong": ("<b>", "</b>"),
            "b": ("<b>", "</b>"),
            "em": ("<i>", "</i>"),
            "i": ("<i>", "</i>"),
            "del": ("<strike>", "</strike>"),
            "s": ("<strike>", "</strike>"),
            "code": ('<font name="Courier">', "</font>"),
        }

        if tag in wrappers:
            opening, closing = wrappers[tag]
            rendered.append(f"{opening}{content}{closing}")

        elif tag == "a":
            href = attrs.get("href", "")
            scheme = urlparse(href).scheme.lower()

            if scheme in ("http", "https", "mailto"):
                safe_href = escape(href, quote=True)
                rendered.append(
                    f'<link href="{safe_href}">{content}</link>'
                )
            else:
                rendered.append(content)

        elif tag == "br":
            rendered.append("<br/>")

        elif tag == "img":
            rendered.append(escape(attrs.get("alt", "")))

        else:
            # Preserve the contents of unsupported inline elements.
            rendered.append(content)

    return "".join(rendered)


def _text_content(node):
    """Extract plain text from an HTML subtree."""

    parts = []

    for child in node["children"]:
        if isinstance(child, str):
            parts.append(child)
        else:
            parts.append(_text_content(child))

    return "".join(parts)


def _render_list(node, styles, depth=0):
    """Render ordered and unordered lists, including nested lists."""

    story = []
    ordered = node["tag"] == "ol"

    try:
        counter = int(node["attrs"].get("start", 1))
    except (TypeError, ValueError):
        counter = 1

    for item in node["children"]:
        if isinstance(item, str) or item["tag"] != "li":
            continue

        bullet = f"{counter}." if ordered else "•"
        counter += 1

        first_content = True
        inline_parts = []

        def flush_inline():
            nonlocal first_content

            text = "".join(inline_parts).strip()
            inline_parts.clear()

            if not text:
                return

            style = ParagraphStyle(
                f"MarkdownListDepth{depth}",
                parent=styles["BodyText"],
                leftIndent=18 * (depth + 1),
                bulletIndent=18 * depth,
                spaceAfter=4,
            )

            story.append(
                Paragraph(
                    text,
                    style,
                    bulletText=bullet if first_content else None,
                )
            )

            first_content = False

        for child in item["children"]:
            if isinstance(child, str):
                inline_parts.append(escape(child))
                continue

            tag = child["tag"]

            if tag in ("ul", "ol"):
                flush_inline()
                story.extend(
                    _render_list(child, styles, depth + 1)
                )
                first_content = False

            elif tag == "p":
                flush_inline()

                paragraph = _render_inline(child["children"]).strip()

                if paragraph:
                    style = ParagraphStyle(
                        f"MarkdownListDepth{depth}",
                        parent=styles["BodyText"],
                        leftIndent=18 * (depth + 1),
                        bulletIndent=18 * depth,
                        spaceAfter=4,
                    )

                    story.append(
                        Paragraph(
                            paragraph,
                            style,
                            bulletText=bullet if first_content else None,
                        )
                    )

                    first_content = False

            else:
                inline_parts.append(_render_inline([child]))

        flush_inline()

    return story


def _render_table(node, styles):
    """Render a Markdown table as a ReportLab table."""

    rows = []

    def collect_rows(current):
        for child in current["children"]:
            if isinstance(child, str):
                continue

            if child["tag"] == "tr":
                rows.append(child)
            elif child["tag"] in ("thead", "tbody", "tfoot"):
                collect_rows(child)

    collect_rows(node)

    if not rows:
        return []

    table_data = []
    has_header = False

    cell_style = ParagraphStyle(
        "MarkdownTableCell",
        parent=styles["BodyText"],
        fontSize=8,
        leading=10,
        spaceAfter=0,
    )

    header_style = ParagraphStyle(
        "MarkdownTableHeader",
        parent=cell_style,
        fontName="Helvetica-Bold",
    )

    for row_index, row in enumerate(rows):
        cells = []

        for cell in row["children"]:
            if isinstance(cell, str):
                continue

            if cell["tag"] not in ("th", "td"):
                continue

            is_header = cell["tag"] == "th"

            if row_index == 0 and is_header:
                has_header = True

            cell_content = _render_inline(cell["children"]).strip()

            cells.append(
                Paragraph(
                    cell_content or " ",
                    header_style if is_header else cell_style,
                )
            )

        if cells:
            table_data.append(cells)

    if not table_data:
        return []

    column_count = max(len(row) for row in table_data)

    # Keep rows rectangular if a Markdown row has missing cells.
    for row in table_data:
        row.extend(
            [Paragraph(" ", cell_style)] * (column_count - len(row))
        )

    available_width = A4[0] - (2 * inch)

    table = Table(
        table_data,
        colWidths=[available_width / column_count] * column_count,
        repeatRows=1 if has_header else 0,
        hAlign="LEFT",
    )

    commands = [
        ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("LEFTPADDING", (0, 0), (-1, -1), 5),
        ("RIGHTPADDING", (0, 0), (-1, -1), 5),
        ("TOPPADDING", (0, 0), (-1, -1), 5),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
    ]

    if has_header:
        commands.append(
            ("BACKGROUND", (0, 0), (-1, 0), colors.lightgrey)
        )

    table.setStyle(TableStyle(commands))

    return [table]


def _render_blocks(nodes, styles, in_quote=False):
    """Recursively convert block-level HTML elements into flowables."""

    story = []

    for node in nodes:
        if isinstance(node, str):
            continue

        tag = node["tag"]
        children = node["children"]

        if tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            level = min(int(tag[1]), 3)
            text = _render_inline(children).strip()

            if text:
                story.append(
                    Paragraph(text, styles[f"Heading{level}"])
                )

        elif tag == "p":
            text = _render_inline(children).strip()

            if text:
                style = (
                    styles["Quote"]
                    if in_quote
                    else styles["BodyText"]
                )
                story.append(Paragraph(text, style))

        elif tag in ("ul", "ol"):
            story.extend(_render_list(node, styles))

        elif tag == "blockquote":
            story.extend(
                _render_blocks(children, styles, in_quote=True)
            )

        elif tag == "pre":
            code_style = ParagraphStyle(
                "MarkdownCode",
                fontName="Courier",
                fontSize=8,
                leading=10,
                leftIndent=8,
                rightIndent=8,
                spaceBefore=6,
                spaceAfter=8,
                backColor=colors.whitesmoke,
            )

            story.append(
                Preformatted(
                    _text_content(node),
                    code_style,
                )
            )

        elif tag == "table":
            story.extend(_render_table(node, styles))

        elif tag == "hr":
            story.append(
                HRFlowable(
                    width="100%",
                    thickness=0.5,
                    color=colors.grey,
                    spaceBefore=8,
                    spaceAfter=8,
                )
            )

        elif tag in ("div", "section", "article"):
            story.extend(
                _render_blocks(children, styles, in_quote)
            )

    return story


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

        # 2. Convert Markdown content into ReportLab flowables.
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

        styles.add(
            ParagraphStyle(
                "Quote",
                parent=styles["BodyText"],
                leftIndent=18,
                textColor=colors.darkgrey,
                spaceBefore=5,
                spaceAfter=8,
            )
        )

        markdown_html = markdown.markdown(
            content,
            extensions=[
                "fenced_code",
                "sane_lists",
                "tables",
            ],
            output_format="xhtml",
        )

        html_parser = MarkdownHtmlTreeParser()
        html_parser.feed(markdown_html)
        html_parser.close()

        story = [
            Paragraph(escape(title.strip()), styles["Title"]),
            Spacer(1, 0.25 * inch),
            *_render_blocks(
                html_parser.root["children"],
                styles,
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