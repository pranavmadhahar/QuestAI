
from dotenv import load_dotenv
load_dotenv()


from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

import sys
sys.path.append("..")

from workflows.state import StudyState


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

study_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are a study assistant.

Answer the user's question using the provided study context.
If the context does not contain enough information, say so.

Study context:
{context}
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

    messages = study_prompt.format_messages(
        context=context,
        history=state["history"],
        query=state["query"]
    )

    response = llm.invoke(messages)

    return {
        "answer": response.content
    }

