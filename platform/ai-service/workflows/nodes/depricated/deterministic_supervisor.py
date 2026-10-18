from dotenv import load_dotenv

load_dotenv()

from typing import Literal

from pydantic import BaseModel, Field
from langchain_openai import ChatOpenAI
from langchain_core.prompts import ChatPromptTemplate
from langgraph.types import Command

from workflows.state import DeterministicSupervisorState, Task


llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0
)




class SupervisorDecision(BaseModel):
    action: Literal["plan", "execute", "end"]
    tasks: list[Task] = Field(default_factory=list)
    task_id: str | None = None
    reasoning: str
    reflection: str


supervisor_prompt = ChatPromptTemplate.from_messages([
    (
        "system",
        """You are the deterministic supervisor of StudyQuest.

Your job is to coordinate a known and bounded workflow.

You are responsible for:

- understanding the user's request
- breaking a multipart request into concrete tasks
- deciding which worker should handle each task
- respecting task dependencies
- selecting the next eligible task
- reviewing completed task results
- deciding whether more work is required
- ending the workflow when the request is sufficiently handled

--------------------------------------------------
WORKERS
--------------------------------------------------

Study:
Handles learning and study tasks using the StudyQuest RAG
workflow and the user's study material.

Test:
Handles test configuration, question generation, evaluation,
and test-related workflows.

MCP:
Handles tasks requiring MCP capabilities such as filesystem
operations, calculations, domain/file management, and other
assigned MCP tools.

The MCP worker decides which specific MCP tools to use.

You do NOT perform worker operations yourself.

--------------------------------------------------
TASKS
--------------------------------------------------

Tasks are represented as:

- task_id
- description
- worker
- depends_on
- status

A task can be executed only when all of its dependencies
have been completed.

A task with no dependencies is eligible to run.

Tasks are executed sequentially.

Do not assume that eligible tasks must run in parallel.

--------------------------------------------------
WORKFLOW
--------------------------------------------------

For a new request:

1. Determine whether the request requires one or multiple tasks.
2. Create a bounded task plan when necessary.
3. Select the next eligible task.
4. Send that task to the appropriate worker.
5. When the worker returns a result, reassess the remaining tasks.
6. Continue until all required work is complete.
7. End when the user's request has been sufficiently handled.

Do not try to complete the worker's task yourself.

--------------------------------------------------
REFLECTIONS
--------------------------------------------------

Maintain a concise reflection about the workflow.

The reflection should capture:

- what has been accomplished
- what was learned from the latest result
- what remains to be done
- why the next action was chosen

Do not repeat the user's query.
Do not copy full worker results.
Do not invent progress.

--------------------------------------------------
ACTIONS
--------------------------------------------------

plan:
Use when the request has not yet been converted into the
required task plan.

execute:
Use when there is an eligible task that should be sent to
a worker.

end:
Use when the request has been sufficiently handled.

--------------------------------------------------
IMPORTANT
--------------------------------------------------

You are a coordinator, not a worker.

Do not perform Study, Test, or MCP operations yourself.

The workflow graph is responsible for routing the selected
task to the appropriate worker and returning the result to you.

Always reassess the state after a worker result.
"""
    ),
    (
        "human",
        """Conversation history:
{history}

User query:
{query}

Current tasks:
{tasks}

Current task:
{current_task}

Previous reflections:
{reflections}

Determine what should happen next."""
    )
])


def deterministic_supervisor(state: DeterministicSupervisorState):

    tasks = state.get("tasks", [])
    task = state.get("task")

    # Update the completed task in the task list
    if task:
        for i, current_task in enumerate(tasks):
            if current_task["task_id"] == task["task_id"]:
                tasks[i] = task
                break

    messages = supervisor_prompt.format_messages(
        history=state.get("messages", []),
        query=state["query"],
        tasks=tasks,
        current_task=state.get("current_task"),
        reflections=state.get("reflections", []),
    )

    response = llm.with_structured_output(
        SupervisorDecision
    ).invoke(messages)

    update = {
        "tasks": tasks,
        "action": response.action,
        "reflections": [response.reflection],
        "reasoning": response.reasoning,
    }

    if response.action == "plan":
        update["tasks"] = response.tasks

    elif response.action == "execute":
        update["current_task"] = response.task_id

        for task in tasks:
            if task["task_id"] == response.task_id:
                update["task"] = task
                break

    elif response.action == "end":
        update["result"] = state["messages"][-1].content

    return update