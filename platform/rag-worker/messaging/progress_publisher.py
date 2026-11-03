import json
import logging
import queue
import threading
import time

import pika

from messaging.rabbitmq import RABBITMQ_URL


logger = logging.getLogger(__name__)

EXCHANGE = "rag"
ROUTING_KEY = "progress"

STOP = object()


def create_publisher_channel(connection):
    channel = connection.channel()

    channel.exchange_declare(
        exchange=EXCHANGE,
        exchange_type="direct",
        durable=True,
    )

    return channel


def publish_events(events):
    connection = None
    channel = None
    pending_event = None

    while True:
        try:
            if pending_event is None:
                try:
                    pending_event = events.get(timeout=0.2)
                    print(f"[PUBLISHER] Retrieved event: {pending_event!r}", flush=True)
                except queue.Empty:
                    if connection is not None and connection.is_open:
                        connection.process_data_events(
                            time_limit=0.2
                        )
                    continue

            if pending_event is STOP:
                events.task_done()
                break

            if connection is None or not connection.is_open:
                params = pika.URLParameters(RABBITMQ_URL)
                connection = pika.BlockingConnection(params)
                channel = None

                logger.info("RAG progress publisher connected")

            if channel is None or not channel.is_open:
                channel = create_publisher_channel(connection)

            connection.process_data_events(time_limit=0)

            # Processing events may have revealed a broker-side
            # channel closure. Recreate the channel before publishing.
            if not channel.is_open:
                channel = create_publisher_channel(connection)

            logger.info("Publishing RAG progress event: %s", pending_event.decode("utf-8"))
            print(f"Publishing RAG progress event: {pending_event.decode('utf-8')}")

            channel.basic_publish(
                exchange=EXCHANGE,
                routing_key=ROUTING_KEY,
                body=pending_event,
            )

            pending_event = None
            events.task_done()

        except Exception:
            logger.exception(
                "Failed to publish RAG progress event"
            )

            if connection is not None:
                try:
                    if connection.is_open:
                        connection.close()
                except Exception:
                    logger.exception(
                        "Failed to close progress publisher connection"
                    )

            connection = None
            channel = None

            time.sleep(2)

    if connection is not None and connection.is_open:
        connection.close()


def create_progress_reporter(file_id: int, user_id: int):
    events = queue.Queue()

    publisher_thread = threading.Thread(
        target=publish_events,
        args=(events,),
        name=f"progress-publisher-{file_id}",
        daemon=True,
    )

    publisher_thread.start()

    def report(stage: str, status: str, message: str):
        event = {
            "type": "rag_progress",
            "file_id": file_id,
            "user_id": user_id,
            "stage": stage,
            "status": status,
            "message": message,
        }
        print(f"[REPORT] Queueing event: {event}", flush=True)

        events.put(json.dumps(event).encode("utf-8"))

    def close():
        events.put(STOP)
        publisher_thread.join()

    report.close = close

    return report