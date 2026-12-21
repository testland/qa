from unittest.mock import MagicMock, patch

from invoices.consumer import handle_delivery
from invoices.processing import TransientError


@patch("invoices.consumer.process_invoice", side_effect=TransientError("tax service 503"))
def test_transient_failure_is_requeued(_process):
    channel = MagicMock()
    method = MagicMock(delivery_tag=7)

    handle_delivery(channel, method, None, b'{"invoice_id": "inv-1"}')

    channel.basic_nack.assert_called_once_with(delivery_tag=7, requeue=True)
