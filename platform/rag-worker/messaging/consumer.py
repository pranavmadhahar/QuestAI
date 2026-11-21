
"""Consume RabbitMQ jobs and execute the RAG document-processing pipeline."""

import json
import logging
from concurrent.futures import ThreadPoolExecutor

import pika

from messaging.rabbitmq import create_rabbitmq_channel
from pipeline.rag_pipeline import run_rag_pipeline
from messaging.progress_publisher import create_progress_reporter
from core.database import close_database_connection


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
    """Retrieve the number of times a job has been rejected by the main queue."""

    x_death = headers.get("x-death", [])

    for death in x_death:
        if death.get("queue") == QUEUE:
            return death.get("count", 0)

    return 0



def run_job_with_progress(file_path, file_id, file_name, user_id):
    """Execute the RAG pipeline and report processing progress."""

    report = create_progress_reporter(file_id, file_name, user_id)

    try:
        result = run_rag_pipeline(file_path, file_id, report)

        report("pipeline", "completed", "Processing complete")
        return result

    except Exception:
        report(
            "pipeline",
            "failed",
            "Processing failed. Please try again.",
        )
        raise

    finally:
        report.close()




def consume_rag_jobs():
    """Consume RAG jobs, execute them in a worker thread, and manage acknowledgements and retries."""

    connection, channel = create_rabbitmq_channel()
    channel.confirm_delivery()
    executor = ThreadPoolExecutor(max_workers=1)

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

        def finish_message(method, properties, body, error):
            """
            Acknowledge or reject a job on Pika's I/O thread.
            This function must not be called directly from the worker thread.
            """
            if error is None:
                channel.basic_ack(
                    delivery_tag=method.delivery_tag,
                )
                print("RAG job completed successfully")
                return

            logger.error(
                "RAG pipeline failed: %s",
                error,
                exc_info=(
                    type(error),
                    error,
                    error.__traceback__,
                ),
            )

            retry_count = get_retry_count(
                properties.headers or {}
            )

            if retry_count + 1 >= MAX_RETRIES:
                print("Maximum retries reached. Sending to DLQ.")

                channel.basic_publish(
                    exchange=EXCHANGE,
                    routing_key=DLQ_ROUTING_KEY,
                    body=body,
                    properties=properties,
                    mandatory=True,
                )

                channel.basic_ack(
                    delivery_tag=method.delivery_tag,
                )
            else:
                print("Sending job to retry queue.")

                channel.basic_nack(
                    delivery_tag=method.delivery_tag,
                    requeue=False,
                )

        def process_message(ch, method, properties, body):
            """
            Receive a RabbitMQ job quickly, then run the expensive
            pipeline outside Pika's I/O thread.
            """
            try:
                message = json.loads(body)
                file_id = message["file_id"]
                file_path = message["file_path"]
                file_name = message["file_name"]
                user_id = message["user_id"]

                if (
                    not isinstance(file_id, int)
                    or isinstance(file_id, bool)
                    or not isinstance(user_id, int)
                    or isinstance(user_id, bool)
                    or not isinstance(file_name, str)
                    or not file_name.strip()
                ):
                    raise ValueError("Invalid file_id, user_id, or file_name")

            except (json.JSONDecodeError, KeyError, TypeError, ValueError,):
                logger.exception("Invalid RAG job message")

                # Invalid jobs cannot be processed successfully.
                channel.basic_publish(
                    exchange=EXCHANGE,
                    routing_key=DLQ_ROUTING_KEY,
                    body=body,
                    properties=properties,
                    mandatory=True,
                )

                channel.basic_ack(
                    delivery_tag=method.delivery_tag,
                )
                return

            retry_count = get_retry_count(
                properties.headers or {}
            )

            print(
                f"Processing file: {file_path} "
                f"(attempt {retry_count + 1})"
            )

            future = executor.submit(
                run_job_with_progress,
                file_path,
                file_id,
                file_name,
                user_id,
            )

            def on_pipeline_done(completed_future):
                try:
                    completed_future.result()
                    error = None
                except Exception as exc:
                    error = exc

                try:
                    connection.add_callback_threadsafe(
                        lambda: finish_message(
                            method,
                            properties,
                            body,
                            error,
                        )
                    )
                except pika.exceptions.ConnectionWrongStateError:
                    logger.exception(
                        "RabbitMQ connection closed before the job "
                        "could be acknowledged or rejected. The job "
                        "may be redelivered."
                    )

            future.add_done_callback(on_pipeline_done)

        # Keep at most one job unacknowledged at a time.
        channel.basic_qos(prefetch_count=1)

        channel.basic_consume(
            queue=QUEUE,
            on_message_callback=process_message,
        )

        print(f"Waiting for messages in '{QUEUE}'...")
        channel.start_consuming()

    except Exception:
        logger.exception("RAG consumer stopped unexpectedly")
        raise

    finally:
        executor.shutdown(wait=True)

        close_database_connection()

        if connection.is_open:
            connection.close()
