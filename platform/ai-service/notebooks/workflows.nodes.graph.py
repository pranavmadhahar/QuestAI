
from langgraph.graph import StateGraph, START, END
from IPython.display import Image, display

from workflows.nodes.router import route_query
from workflows.conditional_edges.route_next import route_next
from workflows.nodes.default_route import default_route
from workflows.nodes.nuanced_supervisor import nuanced_supervisor
from workflows.nodes.deterministic_supervisor import deterministic_supervisor
from workflows.conditional_edges.deterministic_supervisor_route import supervisor_route_decision
from workflows.conditional_edges.nuanced_supervisor_route import nuanced_supervisor_route

from workflows.nodes.deterministic_supervisor_tools import tools_list

from workflows.nodes.studymode import generate_answer
from workflows.nodes.testmode import generate_question
from workflows.nodes.tool_node import tool_node

from workflows.nodes.test_config import configure_test
from workflows.conditional_edges.test_config_check import check_test_configuration
from workflows.nodes.evaluator import evaluate_answers
from workflows.nodes.summarizer import generate_summary

from workflows.state import AppState

workflow = StateGraph(AppState)

workflow.add_node("router", route_query)
workflow.add_node("deterministic_supervisor", deterministic_supervisor)
workflow.add_node("nuanced_supervisor", nuanced_supervisor)
workflow.add_node("default_route", default_route)

workflow.add_node("study", generate_answer)
workflow.add_node("test", generate_question)
workflow.add_node("tool_node", tool_node)
workflow.add_node("mcp", tools_list)

workflow.add_node("configure_test", configure_test)
workflow.add_node("evaluate_answers", evaluate_answers)
workflow.add_node("generate_summary", generate_summary)

workflow.add_edge(START, "router")

workflow.add_conditional_edges("router", route_next, 
                               {
                                   "deterministic_supervisor": "deterministic_supervisor", 
                                   "nuanced_supervisor": "nuanced_supervisor",
                                   "default_route": "default_route",
                               })  

workflow.add_conditional_edges("deterministic_supervisor", supervisor_route_decision,
    {
        "study": "study",
        "test": "configure_test",
        "mcp": "mcp",
        "end": END,
    },)

workflow.add_conditional_edges("configure_test", check_test_configuration, 
    {
        "test": "test",
        "end": "deterministic_supervisor",
    },)
workflow.add_edge("test", "evaluate_answers")
workflow.add_edge("evaluate_answers", "generate_summary")
workflow.add_edge("generate_summary", "deterministic_supervisor")

workflow.add_edge("study", "deterministic_supervisor")
workflow.add_edge("mcp", "deterministic_supervisor")


workflow.add_conditional_edges("nuanced_supervisor", nuanced_supervisor_route, 
    {
        "tools": "tool_node",
        "end": END,
    },)

workflow.add_edge("tool_node", "nuanced_supervisor")
workflow.add_edge("default_route", END)
graph = workflow.compile()

display(Image(graph.get_graph().draw_mermaid_png()))
