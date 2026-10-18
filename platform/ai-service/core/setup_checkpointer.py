import asyncio

from core.checkpointer import get_checkpointer


async def setup():
    async with get_checkpointer() as saver:
        await saver.setup()


if __name__ == "__main__":
    asyncio.run(setup())