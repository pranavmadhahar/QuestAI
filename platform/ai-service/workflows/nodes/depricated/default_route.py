from dotenv import load_dotenv
load_dotenv()

from langchain_openai import ChatOpenAI

from workflows.state import AppState


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)

def default_route(state: AppState):
    response = llm.invoke(state["query"])

    return {
        "result": response.content
    }