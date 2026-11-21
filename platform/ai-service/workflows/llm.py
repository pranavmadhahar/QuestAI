"""Configure the language model used by the AI-service workflows."""

from langchain_openai import ChatOpenAI

llm = ChatOpenAI(
    model="gpt-6-luna",
    reasoning_effort="none",
    temperature=0,
)