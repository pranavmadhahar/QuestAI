"""Orchestrate the document-processing stages of the RAG pipeline."""

from pipeline.loader import load_file
from pipeline.cleaner import clean_documents
from pipeline.chunker import build_chunks
from pipeline.embedder import embed_chunks
from pipeline.storage import store_chunks


def run_rag_pipeline(
    file_path: str,
    file_id: int,
    report_progress=None,
):
    """Load, clean, chunk, embed and store an uploaded document."""

    def report(stage, status, message):
        if report_progress:
            report_progress(stage, status, message)

    report("loading", "started", "Reading the uploaded file")
    documents = load_file(file_path)
    report("loading", "completed", "File loaded")

    report("cleaning", "started", "Cleaning extracted content")
    documents = clean_documents(documents)
    report("cleaning", "completed", "Content cleaned")

    report("chunking", "started", "Splitting content into chunks")
    chunks = build_chunks(documents)

    # Skip embedding and storage when no usable chunks are produced.
    if not chunks:
        report(
            "chunking",
            "completed",
            "No usable text found. Skipping embedding and storage.",
        )
        return 0

    report(
        "chunking",
        "completed",
        f"Created {len(chunks)} chunks",
    )

    report("embedding", "started", "Generating embeddings")
    embeddings = embed_chunks(chunks)
    report("embedding", "completed", "Embeddings generated")

    report("storing", "started", "Saving chunks to the database")
    store_chunks(chunks, embeddings, file_id)
    report("storing", "completed", "Chunks saved successfully")

    return len(chunks)
