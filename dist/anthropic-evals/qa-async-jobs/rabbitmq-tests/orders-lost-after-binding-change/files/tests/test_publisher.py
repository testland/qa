from unittest.mock import MagicMock

from orders.publisher import OrderPublisher


def test_publishes_order_created():
    channel = MagicMock()

    OrderPublisher(channel).publish_order_created({"id": "o-1", "total": 1200})

    kwargs = channel.basic_publish.call_args.kwargs
    assert kwargs["exchange"] == "orders"
    assert kwargs["routing_key"] == "order.created"
