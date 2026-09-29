
from dotenv import load_dotenv
load_dotenv()

from typing import TypedDict
from pydantic import BaseModel
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate

import sys
sys.path.append("..")

from core.embeddings import embeddings
from core.database import conn
from workflows.state import StudyState

llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)



def retrieve_context(state: StudyState):

    query = state["query"]

    # Convert the query into a vector
    query_embedding = embeddings.embed_query(query)

    vector = "[" + ",".join(map(str, query_embedding)) + "]"

    # Find the most similar chunks
    with conn.cursor() as cur:
        cur.execute("""
            SELECT content
            FROM studyquest.chunks
            ORDER BY embedding <=> %s::vector
            LIMIT 5;
        """, (vector,))

        results = cur.fetchall()

    context = [row[0] for row in results]

    return {
        "context": context
    }

