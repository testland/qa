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
