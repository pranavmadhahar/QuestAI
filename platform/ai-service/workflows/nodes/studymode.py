"""Generate study answers using retrieved context and conversation history."""

from langchain_core.prompts import ChatPromptTemplate

from workflows.llm import llm
from workflows.state import StudyState

study_prompt = ChatPromptTemplate.from_messages([

    (
        "system",

        """You are a study assistant.

Answer the user's question clearly and accurately.

If study context is provided:
- Use it as the primary source for your answer.
- Mention the sources of your answer when applicable.
- If the context does not contain enough information, say so clearly.

If no study context is provided:
- Answer the question using your general knowledge.
- Do not claim that the answer comes from the user's study material.

Study context:

{context}

Sources:

{sources}

"""

    ),

    (

        "human",

        """Conversation history:

{history}

Question:

{query}

"""

    )

])


def generate_answer(state: StudyState):
    """Generate a study answer using the available context and conversation history."""

    context = "\n\n".join(state.get("context") or [])
    sources = state.get("sources") or []
    history = state.get("messages", [])

    prompt_messages = study_prompt.format_messages(
        context=context or "No study context available.",
        history=history,
        query=state["query"],
        sources=sources or "No document sources available.",
    )

    response = llm.invoke(prompt_messages)

    return {
        "answer": response.content,
        "messages": [response],
    }

