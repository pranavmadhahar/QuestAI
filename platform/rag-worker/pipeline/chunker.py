"""Split documents into overlapping chunks for RAG processing."""

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter


def build_chunks(documents: list[Document]) -> list[Document]:
    """Split documents into chunks and assign each a sequential index."""

    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=200,
    )

    chunks = splitter.split_documents(documents)

    # Assign an index to each chunk for identification and storage.
    for index, chunk in enumerate(chunks):
        chunk.metadata["chunk_index"] = index

    return chunks
