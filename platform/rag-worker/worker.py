
"""Load worker configuration and start the RAG job consumer."""

from pathlib import Path

from dotenv import load_dotenv

# Load environment variables before importing application modules.
load_dotenv(Path(__file__).resolve().parent / ".env")

from messaging.consumer import consume_rag_jobs


if __name__ == "__main__":
    consume_rag_jobs()
