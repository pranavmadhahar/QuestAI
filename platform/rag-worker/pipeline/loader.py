"""Resolve uploaded files and extract their contents into LangChain documents."""

import os
from pathlib import Path

from docling.document_converter import DocumentConverter
from langchain_community.document_loaders import (
    Docx2txtLoader,
    TextLoader,
)
from langchain_core.documents import Document


STORAGE_ROOT = Path(
    os.environ["STUDYQUEST_STORAGE_ROOT"]
).resolve()


def resolve_file_path(file_path: str) -> Path:
    """Resolve an uploaded file path within the shared storage root."""

    path = Path(file_path)

    # Resolve relative paths against the shared storage root.
    if not path.is_absolute():
        path = STORAGE_ROOT / path

    path = path.resolve()

    # Prevent paths from escaping the storage root.
    if not path.is_relative_to(STORAGE_ROOT):
        raise ValueError("File path is outside the storage root")

    if not path.is_file():
        raise FileNotFoundError(f"Uploaded file not found: {path}")

    return path


def load_pdf(file_path: Path) -> list[Document]:
    """Extract PDF content into documents grouped by section headings."""

    doc = DocumentConverter().convert(file_path).document

    sections: list[Document] = []
    current_heading = None
    current_text: list[str] = []

    def save_section():
        """Save the accumulated text as a document section."""

        if not current_text:
            return

        metadata = {"source": str(file_path)}
        if current_heading:
            metadata["heading"] = current_heading

        sections.append(
            Document(
                page_content="\n\n".join(current_text),
                metadata=metadata,
            )
        )

    for item, _level in doc.iterate_items():
        label = getattr(item.label, "value", str(item.label))
        text = getattr(item, "text", "").strip()

        if label in {"page_header", "page_footer"}:
            continue

        if label == "section_header":
            if text == current_heading:
                continue

            save_section()
            current_text.clear()
            current_heading = text
            continue

        if text:
            current_text.append(text)

    save_section()
    return sections


def load_file(file_path: str) -> list[Document]:
    """Load a supported file and return its contents as LangChain documents."""

    path = resolve_file_path(file_path)
    extension = path.suffix.lower()

    if extension == ".pdf":
        return load_pdf(path)

    if extension in {".txt", ".md"}:
        return TextLoader(str(path)).load()

    if extension == ".docx":
        return Docx2txtLoader(str(path)).load()

    raise ValueError(f"Unsupported file type: {extension}")
