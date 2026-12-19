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
