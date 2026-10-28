from dotenv import load_dotenv
load_dotenv()

from main_agent import create_main_agent

deep_agent = create_main_agent(checkpointer=None)

async def stream_chunks():
    async for message_chunk, metadata in deep_agent.astream(
        {
            "messages": [
                {"role": "user", "content": "Explain Python decorators"}
            ]
        },
        stream_mode="messages",
    ):
        print(
            "NODE:", metadata.get("langgraph_node"),
            "| POSITION:", getattr(message_chunk, "chunk_position", None),
            "| CONTENT:", repr(message_chunk.content)[:150],
        )



if __name__ == "__main__":
    import asyncio
    asyncio.run(stream_chunks())
