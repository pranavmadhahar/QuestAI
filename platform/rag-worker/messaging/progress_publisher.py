"""Publish RAG document-processing progress events through RabbitMQ."""

import json
import logging

import pika

from messaging.rabbitmq import RABBITMQ_URL


logger = logging.getLogger(__name__)

EXCHANGE = "rag"
ROUTING_KEY = "progress"


def create_progress_reporter(file_id: int, file_name: str, user_id: int):
    """Create a progress reporter for a document-processing job."""

    connection = None
    channel = None

    try:
        params = pika.URLParameters(RABBITMQ_URL)
        params.socket_timeout = 2
        params.blocked_connection_timeout = 2

        connection = pika.BlockingConnection(params)
        channel = connection.channel()

        channel.exchange_declare(
            exchange=EXCHANGE,
            exchange_type="direct",
            durable=True,
        )

    except Exception:
        logger.warning(
            "Progress reporting unavailable for file %s",
            file_id,
            exc_info=True,
        )

        if connection is not None and connection.is_open:
            connection.close()

        connection = None
        channel = None

    def report(stage: str, status: str, message: str):
        """Publish a progress event for the current processing stage."""

        nonlocal connection, channel

        if channel is None or not channel.is_open:
            return

        event = {
            "type": "rag_progress",
            "file_id": file_id,
            "file_name": file_name,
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
            logger.warning(
                "Failed to publish progress for file %s. "
                "Disabling progress reporting for this job.",
                file_id,
                exc_info=True,
            )

            if connection is not None and connection.is_open:
                connection.close()

            connection = None
            channel = None

    def close():
        """Close the progress reporter's RabbitMQ channel and connection."""

        nonlocal connection, channel

        if channel is not None and channel.is_open:
            channel.close()

        if connection is not None and connection.is_open:
            connection.close()

        channel = None
        connection = None

    report.close = close

    return report
