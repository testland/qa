import json


def drain(sqs, queue_url, inventory, max_empty_polls=2):
    empty = 0
    while empty < max_empty_polls:
        resp = sqs.receive_message(QueueUrl=queue_url, MaxNumberOfMessages=10, WaitTimeSeconds=1)
        messages = resp.get("Messages", [])
        if not messages:
            empty += 1
            continue
        for message in messages:
            event = json.loads(message["Body"])
            inventory.adjust(event["sku"], event["delta"])
            sqs.delete_message(QueueUrl=queue_url, ReceiptHandle=message["ReceiptHandle"])
