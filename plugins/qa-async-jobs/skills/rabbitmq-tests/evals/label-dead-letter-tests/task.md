# Add the missing dead-letter and retry tests for the label consumer

## Problem Description

The shipping-label consumer has one integration test, for the happy path. Two
behaviours we rely on have no tests at all:

- a label request with an invalid address is rejected and must end up in
  `labels.dead`, where support picks it up;
- when the carrier API is down, the request must go back onto `labels` to be retried.

Add both tests. They run against the RabbitMQ container from `tests/conftest.py`,
like the existing test.

## Output Specification

Add the two tests to `tests/test_consumer.py`. Change `tests/conftest.py` if the
tests need it. Do not change `shipping/consumer.py` or `shipping/topology.py`
unless a test shows they are wrong.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
pika==1.3.2
pytest==8.4.1
testcontainers[rabbitmq]==4.10.0

=============== FILE: shipping/__init__.py ===============
# shipping label worker

=============== FILE: shipping/topology.py ===============
def declare_topology(channel):
    """Declared by the consumer on start-up in every environment."""
    channel.exchange_declare(exchange="shipping", exchange_type="direct", durable=True)
    channel.exchange_declare(exchange="shipping.dlx", exchange_type="direct", durable=True)
    channel.queue_declare(
        queue="labels",
        durable=True,
        arguments={
            "x-queue-type": "quorum",
            "x-dead-letter-exchange": "shipping.dlx",
            "x-dead-letter-routing-key": "labels.dead",
            "x-delivery-limit": 5,
        },
    )
    channel.queue_bind(queue="labels", exchange="shipping", routing_key="label.requested")
    channel.queue_declare(queue="labels.dead", durable=True, arguments={"x-queue-type": "quorum"})
    channel.queue_bind(queue="labels.dead", exchange="shipping.dlx", routing_key="labels.dead")

=============== FILE: shipping/consumer.py ===============
import json

from shipping import carrier, store
from shipping.carrier import CarrierDown, InvalidAddress


def handle(channel, method, properties, body):
    request = json.loads(body)
    try:
        label = carrier.create_label(request)
    except InvalidAddress:
        channel.basic_reject(delivery_tag=method.delivery_tag, requeue=False)
        return
    except CarrierDown:
        channel.basic_nack(delivery_tag=method.delivery_tag, requeue=True)
        return
    store.save_label(request["shipment_id"], label)
    channel.basic_ack(delivery_tag=method.delivery_tag)

=============== FILE: tests/conftest.py ===============
import pika
import pytest
from testcontainers.rabbitmq import RabbitMqContainer


@pytest.fixture(scope="session")
def rabbitmq():
    with RabbitMqContainer("rabbitmq:4.1-management") as container:
        yield container


@pytest.fixture
def channel(rabbitmq):
    conn = pika.BlockingConnection(rabbitmq.get_connection_params())
    ch = conn.channel()
    yield ch
    conn.close()


@pytest.fixture
def labels_queue(channel):
    # plain throwaway queue: much quicker to create and tear down than the quorum setup
    channel.exchange_declare(exchange="shipping", exchange_type="direct")
    channel.queue_declare(queue="labels", durable=False, auto_delete=True)
    channel.queue_bind(queue="labels", exchange="shipping", routing_key="label.requested")
    channel.queue_purge(queue="labels")
    return "labels"

=============== FILE: tests/test_consumer.py ===============
import json
from unittest.mock import patch

from shipping.consumer import handle


def publish(channel, request):
    channel.basic_publish(exchange="shipping", routing_key="label.requested", body=json.dumps(request))


def deliver_one(channel, queue):
    method, properties, body = channel.basic_get(queue=queue)  # manual ack
    assert method is not None, "no message on the queue"
    handle(channel, method, properties, body)


@patch("shipping.consumer.store.save_label")
@patch("shipping.consumer.carrier.create_label", return_value={"tracking": "TRK1"})
def test_valid_request_gets_label(create_label, save_label, channel, labels_queue):
    publish(channel, {"shipment_id": "s-1", "address": {"line1": "1 Dock Rd", "postcode": "AB1 2CD"}})

    deliver_one(channel, labels_queue)

    save_label.assert_called_once_with("s-1", {"tracking": "TRK1"})
    assert channel.queue_declare(queue=labels_queue, passive=True).method.message_count == 0
