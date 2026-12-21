# Stock consumer integration test fails against the staging queue

## Problem Description

`tests/integration/test_stock_consumer.py` passes on LocalStack every time. Since
the nightly job started running the same test against the real staging queue (an
ordinary SQS queue, see `infra/stock.tf`), it fails about one night in ten on the
`history` assertion.

Make the test correct for the kind of queue we actually run, and change the
consumer if the corrected test shows it needs changing. The producer already puts a
unique `eventId` on every event.

## Output Specification

Update the integration test(s) under `tests/integration/` and, if needed,
`app/stock_consumer.py` / `app/inventory.py`. Tests must still run against LocalStack
locally and against staging at night (the queue URL comes from the environment
there).

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
boto3==1.40.10
psycopg[binary]==3.2.9
pytest==8.4.1

=============== FILE: infra/stock.tf ===============
resource "aws_sqs_queue" "stock_events" {
  name                       = "stock-events"
  visibility_timeout_seconds = 30
  receive_wait_time_seconds  = 10
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.stock_events_dlq.arn
    maxReceiveCount     = 5
  })
}

resource "aws_sqs_queue" "stock_events_dlq" {
  name = "stock-events-dlq"
}

=============== FILE: app/inventory.py ===============
class PgInventory:
    def __init__(self, conn):
        self._conn = conn

    def adjust(self, sku, delta):
        with self._conn.transaction():
            self._conn.execute("update stock set qty = qty + %s where sku = %s", (delta, sku))

=============== FILE: app/stock_consumer.py ===============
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

=============== FILE: tests/integration/conftest.py ===============
import os

import boto3
import pytest


class FakeInventory:
    def __init__(self):
        self.levels = {}
        self.history = []

    def adjust(self, sku, delta):
        self.levels[sku] = self.levels.get(sku, 0) + delta
        self.history.append((sku, delta))


@pytest.fixture
def sqs():
    return boto3.client(
        "sqs",
        endpoint_url=os.environ.get("SQS_ENDPOINT", "http://localhost:4566"),
        region_name="eu-west-1",
    )


@pytest.fixture
def queue_url(sqs):
    if "STOCK_QUEUE_URL" in os.environ:
        sqs.purge_queue(QueueUrl=os.environ["STOCK_QUEUE_URL"])
        return os.environ["STOCK_QUEUE_URL"]
    return sqs.create_queue(QueueName="stock-events-test")["QueueUrl"]


@pytest.fixture
def inventory():
    return FakeInventory()

=============== FILE: tests/integration/test_stock_consumer.py ===============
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
