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
