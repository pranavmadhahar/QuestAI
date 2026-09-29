
from dotenv import load_dotenv
load_dotenv()

from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

import sys
sys.path.append("..")

from workflows.state import TestState


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)


test_prompt = ChatPromptTemplate.from_template(
    """You are a study test generator.

    Subject: {query}
    Previous Q&A: {history}

    Use the retrieved study context below to generate the next question:

    {context}

    IMPORTANT:
    - Ask a question based only on the provided study context.
    - Do not simply repeat the previous question.
    - Explore a different aspect of the material.
    - Vary between conceptual, applied, scenario-based, and
      critical-thinking questions when appropriate.
    - Keep the question clear and suitable for learning.

    Respond ONLY in JSON with keys:
    question, context"""
)

def generate_test(state: TestState):

    messages = test_prompt.format(
        query=state["query"],
        history=state["history"],
        context=state["context"]
    )

    response = llm.invoke(messages)

    return {
        "question": response.content
    }
