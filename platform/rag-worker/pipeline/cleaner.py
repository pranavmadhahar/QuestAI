
from langchain_core.documents import Document


def clean_text(text: str) -> str:
    text = text.replace("\x00", "")
    text = " ".join(text.split())
    return text


def clean_documents(documents: list[Document]) -> list[Document]:
    cleaned_documents = []

    for document in documents:

        cleaned_documents.append(
            Document(
                page_content=clean_text(document.page_content),
                metadata=document.metadata,
            )
        )

    return cleaned_documents
