class RefundRejected(Exception):
    """The refund is not allowed (already refunded, over the captured amount, ...)."""


def process_refund(refund):
    from app import payments

    payments.refund(refund["paymentId"], refund["amountMinor"], idempotency_key=refund["refundId"])
