"""Provide a PostgreSQL-backed LangGraph checkpointer."""

from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver

from src.config.settings import DATABASE_URL


def get_checkpointer():
    """Create a PostgreSQL-backed LangGraph checkpointer."""

    return AsyncPostgresSaver.from_conn_string(DATABASE_URL)