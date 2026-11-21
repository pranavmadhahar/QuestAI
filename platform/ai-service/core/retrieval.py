"""Retrieve relevant document chunks using hybrid vector and full-text search."""

from core.embeddings import embeddings
from core.database import pool


def retrieve_context(
    query: str,
    allowed_file_ids: list[int] | None = None,
    candidate_limit: int = 20,
    limit: int = 15,
):
    """Retrieve ranked document context and source metadata for a query."""

    # An empty file scope means no documents are accessible to this query.
    if allowed_file_ids is not None and not allowed_file_ids:
        return {"context": [], "sources": []}

    query_embedding = embeddings.embed_query(query)
    vector = "[" + ",".join(map(str, query_embedding)) + "]"

    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                WITH scoped_chunks AS (
                    SELECT file_id, chunk_index, content, metadata, embedding
                    FROM studyquest.chunks
                    WHERE (%s::int[] IS NULL OR file_id = ANY(%s::int[]))
                ),
                vector_results AS (
                    SELECT
                        file_id,
                        chunk_index,
                        content,
                        metadata,
                        1 - (embedding <=> %s::vector) AS similarity,
                        ROW_NUMBER() OVER (
                            ORDER BY embedding <=> %s::vector
                        ) AS vector_rank
                    FROM scoped_chunks
                    ORDER BY embedding <=> %s::vector
                    LIMIT %s
                ),
                text_results AS (
                    SELECT
                        file_id,
                        chunk_index,
                        ROW_NUMBER() OVER (
                            ORDER BY ts_rank_cd(
                                to_tsvector(
                                    'english',
                                    content || ' ' ||
                                    COALESCE(metadata->>'heading', '')
                                ),
                                plainto_tsquery('english', %s)
                            ) DESC
                        ) AS text_rank
                    FROM scoped_chunks
                    WHERE to_tsvector(
                        'english',
                        content || ' ' ||
                        COALESCE(metadata->>'heading', '')
                    ) @@ plainto_tsquery('english', %s)
                    ORDER BY ts_rank_cd(
                        to_tsvector(
                            'english',
                            content || ' ' ||
                            COALESCE(metadata->>'heading', '')
                        ),
                        plainto_tsquery('english', %s)
                    ) DESC
                    LIMIT %s
                ),
                -- Combine vector and text rankings using Reciprocal Rank Fusion (RRF).
                ranked_results AS (
                    SELECT
                        v.file_id,
                        v.chunk_index,
                        v.content,
                        v.metadata,
                        v.similarity,
                        COALESCE(1.0 / (60 + v.vector_rank), 0) +
                        COALESCE(1.0 / (60 + t.text_rank), 0) AS score
                    FROM vector_results v
                    LEFT JOIN text_results t
                        ON t.file_id = v.file_id
                        AND t.chunk_index = v.chunk_index

                    UNION ALL

                    SELECT
                        c.file_id,
                        c.chunk_index,
                        c.content,
                        c.metadata,
                        0.0 AS similarity,
                        1.0 / (60 + t.text_rank) AS score
                    FROM text_results t
                    JOIN scoped_chunks c
                        ON c.file_id = t.file_id
                        AND c.chunk_index = t.chunk_index
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM vector_results v
                        WHERE v.file_id = t.file_id
                        AND v.chunk_index = t.chunk_index
                    )
                )
                SELECT
                    content, file_id, chunk_index, metadata, similarity, score
                FROM ranked_results
                ORDER BY score DESC
                LIMIT %s;
                """,
                (
                    allowed_file_ids,
                    allowed_file_ids,
                    vector,
                    vector,
                    vector,
                    candidate_limit,
                    query,
                    query,
                    query,
                    candidate_limit,
                    limit,
                ),
            )
            results = cur.fetchall()

    context = [row[0] for row in results]
    sources = [
        {
            "file_id": file_id,
            "chunk_index": chunk_index,
            **(metadata or {}),
            "similarity": float(similarity),
            "retrieval_score": float(score),
        }
        for _, file_id, chunk_index, metadata, similarity, score in results
    ]

    return {"context": context, "sources": sources}