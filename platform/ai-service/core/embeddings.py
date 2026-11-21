"""Provide the embedding model used for document and query vectorisation."""

from langchain_huggingface import HuggingFaceEmbeddings

# Initialise the embedding model used to generate document and query vectors.
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)
