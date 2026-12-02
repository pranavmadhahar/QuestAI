import importlib
import sys
from types import ModuleType, SimpleNamespace
from unittest.mock import Mock, patch

import pytest


database_stub = ModuleType("core.database")
database_stub.close_database_connection = Mock()

pipeline_stub = ModuleType("pipeline.rag_pipeline")
pipeline_stub.run_rag_pipeline = Mock()

with patch.dict(
    sys.modules,
    {
        "core.database": database_stub,
        "pipeline.rag_pipeline": pipeline_stub,
    },
):
    consumer = importlib.import_module("messaging.consumer")


def test_successful_job_is_acknowledged():
    channel = Mock()
    method = SimpleNamespace(delivery_tag=42)
    properties = SimpleNamespace(headers={})

    consumer.finish_message(
        channel,
        method,
        properties,
        b"job",
        None,
    )

    channel.basic_ack.assert_called_once_with(delivery_tag=42)
    channel.basic_nack.assert_not_called()
    channel.basic_publish.assert_not_called()


def test_failed_job_is_rejected_for_retry():
    channel = Mock()
    method = SimpleNamespace(delivery_tag=42)
    properties = SimpleNamespace(
        headers={
            "x-death": [
                {"queue": consumer.QUEUE, "count": 0}
            ]
        }
    )
    error = RuntimeError("Embedding failed")

    consumer.finish_message(
        channel,
        method,
        properties,
        b"job",
        error,
    )

    channel.basic_nack.assert_called_once_with(
        delivery_tag=42,
        requeue=False,
    )
    channel.basic_ack.assert_not_called()
    channel.basic_publish.assert_not_called()


def test_job_reaching_retry_limit_is_sent_to_dlq():
    channel = Mock()
    method = SimpleNamespace(delivery_tag=42)
    properties = SimpleNamespace(
        headers={
            "x-death": [
                {"queue": consumer.QUEUE, "count": 2}
            ]
        }
    )
    body = b"job"
    error = RuntimeError("Embedding failed")

    consumer.finish_message(
        channel,
        method,
        properties,
        body,
        error,
    )

    channel.basic_publish.assert_called_once_with(
        exchange=consumer.EXCHANGE,
        routing_key=consumer.DLQ_ROUTING_KEY,
        body=body,
        properties=properties,
        mandatory=True,
    )
    channel.basic_ack.assert_called_once_with(delivery_tag=42)
    channel.basic_nack.assert_not_called()