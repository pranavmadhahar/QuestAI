"""Initialize the PostgreSQL-backed LangGraph checkpoint tables."""

import asyncio

from core.checkpointer import get_checkpointer


async def setup():
    """Create the database tables required by the LangGraph checkpointer."""

    async with get_checkpointer() as saver:
        await saver.setup()


if __name__ == "__main__":
    asyncio.run(setup())