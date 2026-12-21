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
