"""Persist document chunks, embeddings and metadata in PostgreSQL."""

import json

from langchain_core.documents import Document

from core.database import conn


def store_chunks(
    chunks: list[Document],
    embeddings: list[list[float]],
    file_id: int,
):
    """Store document chunks and their embeddings in PostgreSQL."""

    if len(chunks) != len(embeddings):
        raise ValueError(
            f"Chunk and embedding count mismatch: "
            f"{len(chunks)} chunks, {len(embeddings)} embeddings"
        )

    try:
        with conn.cursor() as cur:
            for chunk, embedding in zip(chunks, embeddings):
                cur.execute(
                    """
                    INSERT INTO studyquest.chunks (
                        file_id,
                        chunk_index,
                        content,
                        embedding,
                        metadata
                    )
                    VALUES (%s, %s, %s, %s, %s)
                    ON CONFLICT (file_id, chunk_index) DO NOTHING
                    """,
                    (
                        file_id,
                        chunk.metadata["chunk_index"],
                        chunk.page_content,
                        embedding,
                        json.dumps(chunk.metadata),
                    ),
                )

        conn.commit()

    except Exception:
        conn.rollback()
        raise
