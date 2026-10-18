from workflows.state import StudyState

def complete_study_task(state: StudyState):

    task = {
        **state["task"],
        "status": "completed",
    }

    return {
        "task": task,
    }