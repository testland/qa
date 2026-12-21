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
