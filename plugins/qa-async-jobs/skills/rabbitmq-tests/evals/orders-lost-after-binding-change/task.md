# Orders returned 201 but never reached fulfilment

## Problem Description

On Tuesday between 10:05 and 11:40, 214 orders were created, the API answered 201
for every one, and none of them reached fulfilment. The publisher logged no errors.
Fulfilment had merged their "order events v2" change at 10:04, which changed the
binding on their queue (see `orders/topology.py`, which mirrors their declaration).

Fulfilment and we will agree the routing key separately; that is not this ticket.
This ticket: whenever RabbitMQ does not actually get an order onto a queue,
`publish_order_created` must raise, so that `place_order` marks the order
unpublished and answers 503 instead of 201. Then add tests that would have caught
Tuesday.

A RabbitMQ container is available to tests through `tests/conftest.py`.

## Output Specification

Change `orders/publisher.py` (and `orders/api.py` only if needed) and add tests
under `tests/`. Do not change `orders/topology.py`.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
pika==1.3.2
pytest==8.4.1
testcontainers[rabbitmq]==4.10.0

=============== FILE: orders/__init__.py ===============
# orders service

=============== FILE: orders/topology.py ===============
def declare_topology(channel):
    """Mirror of fulfilment's declaration (owned by the fulfilment team)."""
    channel.exchange_declare(exchange="orders", exchange_type="topic", durable=True)
    channel.queue_declare(queue="fulfilment.orders", durable=True, arguments={"x-queue-type": "quorum"})
    # order events v2: only v2 payloads are routed to fulfilment from 2026-12-09
    channel.queue_bind(queue="fulfilment.orders", exchange="orders", routing_key="order.created.v2")

=============== FILE: orders/publisher.py ===============
import json

import pika

EXCHANGE = "orders"


class OrderPublisher:
    def __init__(self, channel):
        self._channel = channel

    def publish_order_created(self, order):
        self._channel.basic_publish(
            exchange=EXCHANGE,
            routing_key="order.created",
            body=json.dumps(order),
            properties=pika.BasicProperties(
                content_type="application/json",
                delivery_mode=pika.DeliveryMode.Persistent,
            ),
        )

=============== FILE: orders/api.py ===============
def place_order(payload, publisher, repo):
    order = repo.create(payload)
    try:
        publisher.publish_order_created(order.to_event())
    except Exception:
        repo.mark_unpublished(order.id)
        return {"error": "order saved, publishing will be retried"}, 503
    return {"id": order.id}, 201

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

=============== FILE: tests/test_publisher.py ===============
from unittest.mock import MagicMock

from orders.publisher import OrderPublisher


def test_publishes_order_created():
    channel = MagicMock()

    OrderPublisher(channel).publish_order_created({"id": "o-1", "total": 1200})

    kwargs = channel.basic_publish.call_args.kwargs
    assert kwargs["exchange"] == "orders"
    assert kwargs["routing_key"] == "order.created"
