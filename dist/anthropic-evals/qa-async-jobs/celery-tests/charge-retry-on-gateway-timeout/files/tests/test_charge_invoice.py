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
