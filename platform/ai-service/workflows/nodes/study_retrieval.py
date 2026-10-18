
from core.retrieval import retrieve_context
from workflows.state import StudyState


def retrieve_study_context(state: StudyState):

    retrieved = retrieve_context(state["query"])

    if not retrieved["context"]:
        return {
            "context": [],
            "sources": [],
            "status": "insufficient_context",
        }

    return {
        "context": retrieved["context"],
        "sources": retrieved["sources"],
        "status": "context_found",
    }
