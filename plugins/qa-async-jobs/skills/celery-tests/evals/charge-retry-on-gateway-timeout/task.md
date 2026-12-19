# Prove that gateway timeouts are retried and declines are not

## Problem Description

Finance is reviewing how we charge invoices and asked for evidence, in the test
suite, of two things about `charge_invoice`:

1. When the payment gateway times out, the task is retried, and the first retry is
   scheduled 30 seconds later.
2. When the card is declined, the task is not retried: the invoice is marked
   declined and that's the end of it.

Today only the success path and the already-paid path have tests. CI runs plain
`pytest` with no broker and no worker.

## Output Specification

Add the tests to `tests/test_charge_invoice.py`. Don't change `billing/tasks.py`
unless a test shows it is wrong.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
celery[redis]==5.5.3
pytest==8.4.1

=============== FILE: billing/__init__.py ===============
# invoice billing tasks

=============== FILE: billing/celery_app.py ===============
import os

from celery import Celery

app = Celery("billing", broker=os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0"))
app.conf.task_acks_late = True

=============== FILE: billing/gateway.py ===============
import os

import httpx


class GatewayTimeout(Exception):
    pass


class CardDeclined(Exception):
    pass


def charge(customer_token, amount_cents, idempotency_key):
    try:
        resp = httpx.post(
            f"{os.environ['GATEWAY_URL']}/charges",
            json={"customer": customer_token, "amount": amount_cents},
            headers={"Idempotency-Key": idempotency_key},
            timeout=10,
        )
    except httpx.TimeoutException as exc:
        raise GatewayTimeout(str(exc)) from exc
    if resp.status_code == 402:
        raise CardDeclined(resp.json()["reason"])
    resp.raise_for_status()
    return resp.json()

=============== FILE: billing/tasks.py ===============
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

=============== FILE: billing/models.py ===============
from billing.db import fetch_one, execute


class Invoice:
    def __init__(self, id, customer_token, amount_cents, status):
        self.id = id
        self.customer_token = customer_token
        self.amount_cents = amount_cents
        self.status = status

    @property
    def paid(self):
        return self.status == "paid"

    @classmethod
    def get(cls, invoice_id):
        return cls(*fetch_one("select id, customer_token, amount_cents, status from invoices where id = %s", [invoice_id]))

    def mark_paid(self, charge_id):
        execute("update invoices set status = 'paid', charge_id = %s where id = %s", [charge_id, self.id])

    def mark_declined(self):
        execute("update invoices set status = 'declined' where id = %s", [self.id])

=============== FILE: tests/test_charge_invoice.py ===============
from unittest.mock import MagicMock, patch

from billing.tasks import charge_invoice


def make_invoice(**overrides):
    invoice = MagicMock(paid=False, customer_token="tok_1", amount_cents=4200)
    for key, value in overrides.items():
        setattr(invoice, key, value)
    return invoice


@patch("billing.tasks.gateway.charge")
@patch("billing.tasks.Invoice.get")
def test_charges_unpaid_invoice(get_invoice, charge):
    invoice = make_invoice()
    get_invoice.return_value = invoice
    charge.return_value = {"id": "ch_9"}

    assert charge_invoice(17) == "paid"
    charge.assert_called_once_with("tok_1", 4200, idempotency_key="invoice-17")
    invoice.mark_paid.assert_called_once_with("ch_9")


@patch("billing.tasks.gateway.charge")
@patch("billing.tasks.Invoice.get")
def test_skips_paid_invoice(get_invoice, charge):
    get_invoice.return_value = make_invoice(paid=True)

    assert charge_invoice(17) == "already-paid"
    charge.assert_not_called()
