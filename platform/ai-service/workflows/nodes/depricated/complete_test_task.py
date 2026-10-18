from workflows.state import TestState

def complete_test_task(state: TestState):

    task = {
        **state["task"],
        "status": "completed",
    }

    return {
        "task": task,
    }