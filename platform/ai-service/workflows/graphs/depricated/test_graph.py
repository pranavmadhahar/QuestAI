
from langgraph.graph import StateGraph, END

from workflows.nodes.testmode import generate_question
from workflows.nodes.test_config import configure_test
from workflows.nodes.complete_test_task import complete_test_task
from workflows.conditional_edges.test_config_check import check_test_configuration
from workflows.nodes.evaluator import evaluate_answers
from workflows.nodes.summarizer import generate_summary

from workflows.state import TestState

def create_test_graph():

    workflow = StateGraph(TestState)

    workflow.add_node("configure_test", configure_test)
    workflow.add_node("test", generate_question)
    workflow.add_node("evaluate_answers", evaluate_answers)
    workflow.add_node("generate_summary", generate_summary)
    workflow.add_node("complete_test_task", complete_test_task)

    workflow.set_entry_point("configure_test")

    workflow.add_conditional_edges("configure_test", check_test_configuration, 
    {
        "test": "test",
        "end": "complete_test_task",
    },)

    workflow.add_edge("test", "evaluate_answers")
    workflow.add_edge("evaluate_answers", "generate_summary")
    workflow.add_edge("generate_summary", "complete_test_task")
    workflow.add_edge("complete_test_task", END)



    return workflow.compile()
