
from pipeline.loader import load_file
from pipeline.cleaner import clean_documents
from pipeline.chunker import build_chunks
from pipeline.embedder import embed_chunks
from pipeline.storage import store_chunks


def run_rag_pipeline(file_path: str, file_id: int):

    documents = load_file(file_path)

    documents = clean_documents(documents)

    chunks = build_chunks(documents)

    embeddings = embed_chunks(chunks)

    store_chunks(
        chunks,
        embeddings,
        file_id,
    )

    return len(chunks)
