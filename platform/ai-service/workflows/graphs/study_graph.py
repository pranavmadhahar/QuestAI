
from langgraph.graph import StateGraph, END

from workflows.nodes.studymode import generate_answer
from workflows.state import StudyState
from workflows.nodes.study_retrieval import retrieve_study_context


def create_study_graph():

    workflow = StateGraph(StudyState)

    workflow.add_node("study_context", retrieve_study_context)
    workflow.add_node("study", generate_answer)

    workflow.set_entry_point("study_context")

    workflow.add_edge("study_context", "study")
    workflow.add_edge("study", END)

    return workflow.compile()
