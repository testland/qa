# Invoices lost during the tax-service outage

## Problem Description

Yesterday the tax service was down for about 40 minutes. In that time the invoice
consumer took 1,180 messages off `invoices.issue` and not one of those invoices was
issued, not even after the tax service came back. Afterwards `invoices.issue` was
empty and so was the dead-letter queue. The consumer also reconnected a few hundred
times during the outage, which we had put down to the outage itself.

Transient failures are supposed to be requeued and retried; our unit test says the
consumer nacks with `requeue=True`, and it passes.

Find out why the invoices were lost, fix the consumer, and add a test that would
have caught it. A RabbitMQ container is available to tests through
`tests/conftest.py`.

## Output Specification

Fix `invoices/consumer.py` and add the test(s) under `tests/`. The queue topology
in `invoices/topology.py` is shared with other services; don't change it.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
pika==1.3.2
pytest==8.4.1
testcontainers[rabbitmq]==4.10.0

=============== FILE: invoices/__init__.py ===============
# invoice issuing worker

=============== FILE: invoices/topology.py ===============
def declare_topology(channel):
    channel.exchange_declare(exchange="invoices.dlx", exchange_type="direct", durable=True)
    channel.queue_declare(queue="invoices.issue.dead", durable=True, arguments={"x-queue-type": "quorum"})
    channel.queue_bind(queue="invoices.issue.dead", exchange="invoices.dlx", routing_key="invoices.issue")
    channel.queue_declare(
        queue="invoices.issue",
        durable=True,
        arguments={
            "x-queue-type": "quorum",
            "x-dead-letter-exchange": "invoices.dlx",
            "x-dead-letter-routing-key": "invoices.issue",
        },
    )

=============== FILE: invoices/processing.py ===============
class TransientError(Exception):
    """Dependency unavailable; worth retrying."""


class PermanentError(Exception):
    """The message can never be processed."""


def process_invoice(message):
    from invoices import tax, ledger

    try:
        rate = tax.rate_for(message["country"], message["category"])
    except tax.Unavailable as exc:
        raise TransientError(str(exc)) from exc
    except KeyError as exc:
        raise PermanentError(f"missing field {exc}") from exc
    ledger.issue_invoice(message["invoice_id"], rate)

=============== FILE: invoices/consumer.py ===============
import json
import logging

from invoices.processing import PermanentError, TransientError, process_invoice

log = logging.getLogger(__name__)
QUEUE = "invoices.issue"


def handle_delivery(channel, method, properties, body):
    try:
        process_invoice(json.loads(body))
    except TransientError:
        log.warning("transient failure, requeueing", exc_info=True)
        channel.basic_nack(delivery_tag=method.delivery_tag, requeue=True)
    except PermanentError:
        log.error("permanent failure, dead-lettering", exc_info=True)
        channel.basic_nack(delivery_tag=method.delivery_tag, requeue=False)


def start(channel):
    channel.basic_qos(prefetch_count=10)
    channel.basic_consume(queue=QUEUE, on_message_callback=handle_delivery, auto_ack=True)
    channel.start_consuming()

=============== FILE: tests/conftest.py ===============
import pika
import pytest
from testcontainers.rabbitmq import RabbitMqContainer


@pytest.fixture(scope="session")
def rabbitmq():
    with RabbitMqContainer("rabbitmq:4.1-management") as container:
        yield container


@pytest.fixture
def connection(rabbitmq):
    conn = pika.BlockingConnection(rabbitmq.get_connection_params())
    yield conn
    conn.close()

=============== FILE: tests/test_consumer.py ===============
from unittest.mock import MagicMock, patch

from invoices.consumer import handle_delivery
from invoices.processing import TransientError


@patch("invoices.consumer.process_invoice", side_effect=TransientError("tax service 503"))
def test_transient_failure_is_requeued(_process):
    channel = MagicMock()
    method = MagicMock(delivery_tag=7)

    handle_delivery(channel, method, None, b'{"invoice_id": "inv-1"}')

    channel.basic_nack.assert_called_once_with(delivery_tag=7, requeue=True)
