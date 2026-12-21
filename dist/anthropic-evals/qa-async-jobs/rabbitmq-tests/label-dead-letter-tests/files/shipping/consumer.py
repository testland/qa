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
