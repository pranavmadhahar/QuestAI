
"""Generate embedding vectors for document chunks."""

from langchain_core.documents import Document

from core.embeddings import embeddings


def embed_chunks(chunks: list[Document]) -> list[list[float]]:
    """Generate an embedding vector for each document chunk."""

    texts = [chunk.page_content for chunk in chunks]

    vectors = embeddings.embed_documents(texts)

    return vectors
