"""Initialize the Hugging Face embedding model used by the RAG worker."""

from langchain_huggingface import HuggingFaceEmbeddings


# Initialize the embedding model.
embeddings = HuggingFaceEmbeddings(
    model_name="sentence-transformers/all-MiniLM-L6-v2"
)
