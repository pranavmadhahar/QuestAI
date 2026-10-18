import json
import logging

from messaging.rabbitmq import create_rabbitmq_channel
from pipeline.rag_pipeline import run_rag_pipeline


logger = logging.getLogger(__name__)

EXCHANGE = "rag"
QUEUE = "rag-pipeline"
ROUTING_KEY = "embeddings"

RETRY_QUEUE = "rag-retry"
RETRY_ROUTING_KEY = "retry"

DLQ = "rag-dlq"
DLQ_ROUTING_KEY = "failed"

MAX_RETRIES = 3
RETRY_DELAY = 5000


def get_retry_count(headers):
    x_death = headers.get("x-death", [])

    for death in x_death:
        if death.get("queue") == QUEUE:
            return death.get("count", 0)

    return 0


def consume_rag_jobs():
    connection, channel = create_rabbitmq_channel()

    try:
        # Main exchange
        channel.exchange_declare(
            exchange=EXCHANGE,
            exchange_type="direct",
            durable=True,
        )

        # Main queue
        channel.queue_declare(
            queue=QUEUE,
            durable=True,
            arguments={
                "x-dead-letter-exchange": EXCHANGE,
                "x-dead-letter-routing-key": RETRY_ROUTING_KEY,
            },
        )

        channel.queue_bind(
            queue=QUEUE,
            exchange=EXCHANGE,
            routing_key=ROUTING_KEY,
        )

        # Retry queue
        channel.queue_declare(
            queue=RETRY_QUEUE,
            durable=True,
            arguments={
                "x-message-ttl": RETRY_DELAY,
                "x-dead-letter-exchange": EXCHANGE,
                "x-dead-letter-routing-key": ROUTING_KEY,
            },
        )

        channel.queue_bind(
            queue=RETRY_QUEUE,
            exchange=EXCHANGE,
            routing_key=RETRY_ROUTING_KEY,
        )

        # Dead-letter queue
        channel.queue_declare(
            queue=DLQ,
            durable=True,
        )

        channel.queue_bind(
            queue=DLQ,
            exchange=EXCHANGE,
            routing_key=DLQ_ROUTING_KEY,
        )

        def process_message(ch, method, properties, body):
            message = json.loads(body)

            file_id = message["file_id"]
            file_path = message["file_path"]

            retry_count = get_retry_count(
                properties.headers or {}
            )

            print(
                f"Processing file: {file_path} "
                f"(attempt {retry_count + 1})"
            )

            try:
                run_rag_pipeline(file_path, file_id)

                ch.basic_ack(
                    delivery_tag=method.delivery_tag
                )

                print("RAG job completed successfully")

            except Exception as error:
                logger.exception("RAG job failed")

                if retry_count + 1 >= MAX_RETRIES:
                    print("Maximum retries reached. Sending to DLQ.")

                    logger.error(
                        "RAG job permanently failed: file_id=%s, file_path=%s, retry_count=%s, error=%s",
                        file_id,
                        file_path,
                        retry_count + 1,
                        error,
                    )

                    ch.basic_publish(
                        exchange=EXCHANGE,
                        routing_key=DLQ_ROUTING_KEY,
                        body=body,
                        properties=properties,
                    )

                    ch.basic_ack(
                        delivery_tag=method.delivery_tag
                    )

                else:
                    print("Sending job to retry queue.")

                    ch.basic_nack(
                        delivery_tag=method.delivery_tag,
                        requeue=False,
                    )

        channel.basic_consume(
            queue=QUEUE,
            on_message_callback=process_message,
        )

        print(f"Waiting for messages in '{QUEUE}'...")

        channel.start_consuming()

    except Exception as error:
        print(f"Consumer error: {error}")
        raise

    finally:
        connection.close()