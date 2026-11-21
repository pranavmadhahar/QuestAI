"""Manage RabbitMQ connections and channels for the RAG worker."""

import os

import pika


RABBITMQ_URL = os.getenv(
    "RABBITMQ_URL",
    "amqp://localhost:5672"
)


def create_rabbitmq_channel():
    """Create and return a RabbitMQ connection and channel."""

    try:
        connection = pika.BlockingConnection(
            pika.URLParameters(RABBITMQ_URL)
        )

        channel = connection.channel()

        return connection, channel

    except Exception as error:
        print(f"Failed to connect to RabbitMQ: {error}")
        raise
