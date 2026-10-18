
import json
from langchain_core.documents import Document
from core.database import conn


def store_chunks(
    chunks: list[Document],
    embeddings: list[list[float]],
    file_id: int,
):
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
