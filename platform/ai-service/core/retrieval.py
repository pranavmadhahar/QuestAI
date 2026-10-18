from dotenv import load_dotenv
load_dotenv()

import sys
sys.path.append("..")

from core.embeddings import embeddings
from core.database import conn


def retrieve_context(query: str):
    query_embedding = embeddings.embed_query(query)
    vector = "[" + ",".join(map(str, query_embedding)) + "]"

    with conn.cursor() as cur:
        cur.execute("""
            SELECT content, file_id, chunk_index, metadata
            FROM studyquest.chunks
            ORDER BY embedding <=> %s::vector
            LIMIT 5;
        """, (vector,))

        results = cur.fetchall()

    context = [row[0] for row in results]
    sources = [
        {
            "file_id": file_id,
            "chunk_index": chunk_index,
            **(metadata or {}),
        }
        for _, file_id, chunk_index, metadata in results
    ]

    return {
        "context": context,
        "sources": sources,
    }
