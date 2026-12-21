import json
import logging

from invoices.processing import PermanentError, TransientError, process_invoice

log = logging.getLogger(__name__)
QUEUE = "invoices.issue"


def handle_delivery(channel, method, properties, body):
    try:
        process_invoice(json.loads(body))
    except TransientError:
        log.warning("transient failure, requeueing", exc_info=True)
        channel.basic_nack(delivery_tag=method.delivery_tag, requeue=True)
    except PermanentError:
        log.error("permanent failure, dead-lettering", exc_info=True)
        channel.basic_nack(delivery_tag=method.delivery_tag, requeue=False)


def start(channel):
    channel.basic_qos(prefetch_count=10)
    channel.basic_consume(queue=QUEUE, on_message_callback=handle_delivery, auto_ack=True)
    channel.start_consuming()
