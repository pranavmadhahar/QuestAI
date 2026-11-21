"""Resolve study requests to files in the user's knowledge workspace."""

from typing import Literal

from workflows.llm import llm
from pydantic import BaseModel, Field

from core.database import pool
from workflows.state import StudyState


class SourceResolution(BaseModel):
    """Represent the source selection returned by the resolution model."""

    mode: Literal["file", "domain", "subdomain", "topic", "none"]
    file_ids: list[int] = Field(default_factory=list)
    domain_id: int | None = None
    subdomain_id: int | None = None


resolver_llm = llm.with_structured_output(SourceResolution)


def resolve_study_sources(state: StudyState):
    """Resolve the user's study request to accessible uploaded files."""

    user_id = state.get("user_id")

    if user_id is None:
        return {
            "allowed_file_ids": [],
            "context": [],
            "sources": [],
            "status": "insufficient_context",
        }
    with pool.connection() as conn:
        with conn.cursor() as cur:
            cur.execute(
                """
                SELECT
                    f.id AS file_id,
                    f.name AS file_name,
                    f.domain_id,
                    d.name AS domain_name,
                    f.subdomain_id,
                    s.name AS subdomain_name,
                    s.parent_id
                FROM studyquest.files f
                JOIN studyquest.domains d
                    ON d.id = f.domain_id
                    AND d.user_id = f.user_id
                LEFT JOIN studyquest.subdomains s
                    ON s.id = f.subdomain_id
                    AND s.user_id = f.user_id
                WHERE f.user_id = %s
                ORDER BY d.name, s.name NULLS FIRST, f.name
                """,
                (user_id,),
            )
            rows = cur.fetchall()

    inventory = [
        {
            "file_id": row[0],
            "file_name": row[1],
            "domain_id": row[2],
            "domain_name": row[3],
            "subdomain_id": row[4],
            "subdomain_name": row[5],
            "parent_id": row[6],
        }
        for row in rows
    ]

    if not inventory:
        return {
            "allowed_file_ids": [],
            "context": [],
            "sources": [],
            "status": "insufficient_context",
        }

    resolution = resolver_llm.invoke(
        [
            (
                "system",
                """
                Resolve the user's study request to their uploaded sources.

                Select only IDs present in the supplied inventory.

                - file: select explicitly requested file(s).
                - domain: select the requested domain and its files.
                - subdomain: select the requested subdomain and
                  its descendants' files.
                - topic: select files whose names and domain/subdomain
                  associations make them relevant to the topic.
                - none: no relevant uploaded source exists.

                If the requested topic is not represented in the inventory,
                choose none. Never select unrelated files merely because
                they are available.
                Return structured output only.
                """,
            ),
            (
                "human",
                f"Study request:\n{state['query']}\n\n"
                f"Uploaded source inventory:\n{inventory}",
            ),
        ]
    )

    valid_file_ids = {item["file_id"] for item in inventory}
    selected_ids = set(resolution.file_ids) & valid_file_ids

    if resolution.mode == "domain":
        if resolution.domain_id not in {
            item["domain_id"] for item in inventory
        }:
            selected_ids = set()
        else:
            selected_ids = {
                item["file_id"]
                for item in inventory
                if item["domain_id"] == resolution.domain_id
            }

    elif resolution.mode == "subdomain":
        subdomains = {
            item["subdomain_id"]: item["parent_id"]
            for item in inventory
            if item["subdomain_id"] is not None
        }

        if resolution.subdomain_id not in subdomains:
            selected_ids = set()
        else:
            descendant_ids = {resolution.subdomain_id}

            while True:
                previous_count = len(descendant_ids)
                descendant_ids.update(
                    subdomain_id
                    for subdomain_id, parent_id in subdomains.items()
                    if parent_id in descendant_ids
                )
                if len(descendant_ids) == previous_count:
                    break

            selected_ids = {
                item["file_id"]
                for item in inventory
                if item["subdomain_id"] in descendant_ids
            }

    elif resolution.mode == "none":
        selected_ids = set()

    allowed_file_ids = sorted(selected_ids)

    return {
        "allowed_file_ids": allowed_file_ids,
        "context": [],
        "sources": [],
        "status": (
            "context_found" if allowed_file_ids
            else "insufficient_context"
        ),
    }