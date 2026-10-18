

from langgraph.graph import StateGraph, END

from workflows.nodes.test_retrieval import retrieve_test_context
from workflows.conditional_edges.test_route import test_route
from workflows.nodes.testconfig import configure_test
from workflows.conditional_edges.test_config_check import check_test_configuration
from workflows.nodes.testmode import generate_question
from workflows.nodes.record_test_answer import record_test_answer
from workflows.conditional_edges.test_progress import test_progress
from workflows.nodes.evaluator import evaluate_answers
from workflows.nodes.summarizer import generate_summary
from workflows.nodes.request_test_configuration import request_test_configuration
from workflows.nodes.report_context import report_insufficient_context

from workflows.state import TestState


def create_test_graph(checkpointer=None):
    workflow = StateGraph(TestState)

    workflow.add_node("retrieve_context", retrieve_test_context)
    workflow.add_node("testconfig", configure_test)
    workflow.add_node("test", generate_question)
    workflow.add_node("record_answer", record_test_answer)
    workflow.add_node("evaluate_answers", evaluate_answers)
    workflow.add_node("generate_summary", generate_summary)
    workflow.add_node(
        "request_test_configuration",
        request_test_configuration,
    )
    workflow.add_node("report_context", report_insufficient_context)

    workflow.set_entry_point("retrieve_context")

    workflow.add_conditional_edges(
        "retrieve_context",
        test_route,
        {
            "testconfig": "testconfig",
            "end": "report_context",
        },
    )

    workflow.add_conditional_edges(
        "testconfig",
        check_test_configuration,
        {
            "test": "test",
            "end": "request_test_configuration",
        },
    )

    workflow.add_edge("test", "record_answer")

    workflow.add_conditional_edges(
        "record_answer",
        test_progress,
        {
            "test": "test",
            "evaluate_answers": "evaluate_answers",
        },
    )

    workflow.add_edge("evaluate_answers", "generate_summary")
    workflow.add_edge("generate_summary", END)
    workflow.add_edge("request_test_configuration", END)
    workflow.add_edge("report_context", END)

    return workflow.compile(checkpointer=checkpointer)
