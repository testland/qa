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
