"""Manage the shared PostgreSQL connection pool."""

from psycopg_pool import ConnectionPool

from src.config.settings import DATABASE_URL


pool = ConnectionPool(
    conninfo=DATABASE_URL,
    open=False,
)


def open_pool():
    """Open the shared PostgreSQL connection pool."""

    pool.open(wait=True)


def close_pool():
    """Close the shared PostgreSQL connection pool."""

    pool.close()