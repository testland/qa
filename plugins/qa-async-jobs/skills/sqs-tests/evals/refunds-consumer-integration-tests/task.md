# Integration tests for the refunds consumer before go-live

## Problem Description

We are about to switch the refunds consumer on in production. Platform's go-live
checklist asks for integration tests showing how the consumer behaves against the
real queue setup, which is defined in `infra/refunds.tf`. So far we only have unit
tests with a `MagicMock` SQS client.

Please write the integration tests. They run against LocalStack
(`docker-compose.yml`, endpoint in `SQS_ENDPOINT`) locally and in CI.

## Output Specification

Add the tests under `tests/integration/` (with a `conftest.py` if you need one).
Don't change `app/refund_consumer.py` unless a test shows it is wrong.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
boto3==1.40.10
pytest==8.4.1

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .

=============== FILE: infra/refunds.tf ===============
resource "aws_sqs_queue" "refunds" {
  name                       = "refunds"
  visibility_timeout_seconds = 120
  receive_wait_time_seconds  = 20
  redrive_policy = jsonencode({
    deadLetterTargetArn = aws_sqs_queue.refunds_dlq.arn
    maxReceiveCount     = 4
  })
}

resource "aws_sqs_queue" "refunds_dlq" {
  name                      = "refunds-dlq"
  message_retention_seconds = 1209600
}

=============== FILE: app/refunds.py ===============
class RefundRejected(Exception):
    """The refund is not allowed (already refunded, over the captured amount, ...)."""


def process_refund(refund):
    from app import payments

    payments.refund(refund["paymentId"], refund["amountMinor"], idempotency_key=refund["refundId"])

=============== FILE: app/refund_consumer.py ===============
import json
import logging

from app.refunds import RefundRejected

log = logging.getLogger(__name__)


def poll_once(sqs, queue_url, process_refund, wait_seconds=20):
    resp = sqs.receive_message(
        QueueUrl=queue_url,
        MaxNumberOfMessages=10,
        WaitTimeSeconds=wait_seconds,
        AttributeNames=["ApproximateReceiveCount"],
    )
    handled = 0
    for message in resp.get("Messages", []):
        refund = json.loads(message["Body"])
        try:
            process_refund(refund)
        except RefundRejected as exc:
            log.info("refund %s rejected: %s", refund.get("refundId"), exc)
        except Exception:
            log.exception("refund %s failed, leaving it for redelivery", refund.get("refundId"))
            continue
        sqs.delete_message(QueueUrl=queue_url, ReceiptHandle=message["ReceiptHandle"])
        handled += 1
    return handled

=============== FILE: tests/unit/test_refund_consumer.py ===============
import json
from unittest.mock import MagicMock

from app.refund_consumer import poll_once


def test_deletes_processed_refund():
    sqs = MagicMock()
    sqs.receive_message.return_value = {
        "Messages": [{"Body": json.dumps({"refundId": "rf-1", "paymentId": "p-1", "amountMinor": 500}), "ReceiptHandle": "h-1"}]
    }
    process = MagicMock()

    assert poll_once(sqs, "q", process, wait_seconds=0) == 1
    sqs.delete_message.assert_called_once_with(QueueUrl="q", ReceiptHandle="h-1")


def test_keeps_failed_refund():
    sqs = MagicMock()
    sqs.receive_message.return_value = {
        "Messages": [{"Body": json.dumps({"refundId": "rf-2", "paymentId": "p-2", "amountMinor": 500}), "ReceiptHandle": "h-2"}]
    }
    process = MagicMock(side_effect=TimeoutError("payments api"))

    assert poll_once(sqs, "q", process, wait_seconds=0) == 0
    sqs.delete_message.assert_not_called()

=============== FILE: docker-compose.yml ===============
services:
  localstack:
    image: localstack/localstack:4.7
    ports: ["4566:4566"]
    environment:
      SERVICES: sqs
