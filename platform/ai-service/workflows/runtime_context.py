"""Define the runtime context passed to StudyQuest tools and workflows."""

from dataclasses import dataclass


@dataclass
class StudyQuestContext:
    """Store the user identity associated with the current workflow."""

    user_id: int | None