import json
import logging

from messaging.rabbitmq import create_rabbitmq_channel

logger = logging.getLogger(__name__)


EXCHANGE = "rag"
ROUTING_KEY = "progress"


def create_progress_reporter(file_id: int, user_id: int):
    connection, channel = create_rabbitmq_channel()

    channel.exchange_declare(
        exchange=EXCHANGE,
        exchange_type="direct",
        durable=True,
    )

    def report(stage: str, status: str, message: str):
        event = {
            "type": "rag_progress",
            "file_id": file_id,
            "user_id": user_id,
            "stage": stage,
            "status": status,
            "message": message,
        }

        try:
            channel.basic_publish(
                exchange=EXCHANGE,
                routing_key=ROUTING_KEY,
                body=json.dumps(event).encode("utf-8"),
            )
        except Exception:
            logger.exception("Failed to publish RAG progress event")


    return connection, channel, report