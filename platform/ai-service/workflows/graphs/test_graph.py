"""Define the LangGraph workflow for test generation and evaluation."""

from langgraph.graph import StateGraph, END

from workflows.nodes.test_retrieval import retrieve_test_context
from workflows.nodes.testconfig import configure_test
from workflows.nodes.testmode import generate_question
from workflows.nodes.record_test_answer import record_test_answer
from workflows.nodes.evaluator import evaluate_answers
from workflows.nodes.summarizer import generate_summary
from workflows.nodes.report_context import report_insufficient_context
from workflows.nodes.resolve_test_sources import resolve_test_sources
from workflows.nodes.fill_in_the_blanks import fill_in_the_blanks

from workflows.conditional_edges.test_progress import test_progress
from workflows.conditional_edges.test_route import (
    source_route,
    recovery_route,
)
from workflows.state import TestState, TestContext


def create_test_graph(checkpointer=None):
    """Create and compile the test workflow with an optional checkpointer."""

    workflow = StateGraph(
        TestState,
        context_schema=TestContext,
    )

    workflow.add_node("resolve_sources", resolve_test_sources)
    workflow.add_node("retrieve_context", retrieve_test_context)
    workflow.add_node("testconfig", configure_test)
    workflow.add_node("fill_in_the_blanks", fill_in_the_blanks)
    workflow.add_node("test", generate_question)
    workflow.add_node("record_answer", record_test_answer)
    workflow.add_node("evaluate_answers", evaluate_answers)
    workflow.add_node("generate_summary", generate_summary)
    workflow.add_node("report_context", report_insufficient_context)

    workflow.set_entry_point("resolve_sources")

    workflow.add_conditional_edges(
        "resolve_sources",
        source_route,
        {"retrieve_context": "retrieve_context"},
    )

    # Both checks always run before recovery.
    workflow.add_edge("retrieve_context", "testconfig")
    workflow.add_edge("testconfig", "fill_in_the_blanks")

    # Recovery either prepares a usable test or reports failure.
    workflow.add_conditional_edges(
        "fill_in_the_blanks",
        recovery_route,
        {
            "test": "test",
            "end": "report_context",
        },
    )

    # Existing test lifecycle remains unchanged.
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
    workflow.add_edge("report_context", END)

    return workflow.compile(checkpointer=checkpointer)