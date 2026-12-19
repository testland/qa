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
