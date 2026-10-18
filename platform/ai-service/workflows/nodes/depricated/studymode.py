from dotenv import load_dotenv
load_dotenv()


from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate



import sys
sys.path.append("..")

from core.retrieval import retrieve_context
from workflows.state import StudyState
from tool_registry.tool_sets import research_tools


tools = research_tools


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

llm_with_tools = llm.bind_tools(tools)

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

    retrieved = retrieve_context(state["task"]["description"])

    context = "\n\n".join(retrieved["context"])
    messages = state.get("messages", [])
    sources = state.get("sources", [])

    messages = study_prompt.format_messages(
        context=context,
        history=messages,
        query=state["task"],
        sources=sources
    )

    response = llm_with_tools.invoke(messages)

    return {
        "messages": [response]
    }

