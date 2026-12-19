from billing import gateway
from billing.celery_app import app
from billing.models import Invoice


@app.task(bind=True, max_retries=5)
def charge_invoice(self, invoice_id):
    invoice = Invoice.get(invoice_id)
    if invoice.paid:
        return "already-paid"
    try:
        charge = gateway.charge(
            invoice.customer_token,
            invoice.amount_cents,
            idempotency_key=f"invoice-{invoice_id}",
        )
    except gateway.GatewayTimeout as exc:
        # 30s, 60s, 120s, ...
        raise self.retry(exc=exc, countdown=30 * 2 ** self.request.retries)
    except gateway.CardDeclined:
        invoice.mark_declined()
        return "declined"
    invoice.mark_paid(charge["id"])
    return "paid"
