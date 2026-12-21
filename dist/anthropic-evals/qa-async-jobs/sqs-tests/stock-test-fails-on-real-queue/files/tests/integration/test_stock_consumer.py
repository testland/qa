import json

from app.stock_consumer import drain


def test_applies_events_in_order(sqs, queue_url, inventory):
    events = [
        {"eventId": "e1", "sku": "SKU-7", "delta": 10},
        {"eventId": "e2", "sku": "SKU-7", "delta": -3},
        {"eventId": "e3", "sku": "SKU-9", "delta": 5},
        {"eventId": "e4", "sku": "SKU-7", "delta": -2},
        {"eventId": "e5", "sku": "SKU-9", "delta": -1},
    ]
    for event in events:
        sqs.send_message(QueueUrl=queue_url, MessageBody=json.dumps(event))

    drain(sqs, queue_url, inventory)

    assert inventory.history == [(e["sku"], e["delta"]) for e in events]
    assert inventory.levels == {"SKU-7": 5, "SKU-9": 4}
