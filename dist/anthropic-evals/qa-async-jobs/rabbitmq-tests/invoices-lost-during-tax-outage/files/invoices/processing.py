class TransientError(Exception):
    """Dependency unavailable; worth retrying."""


class PermanentError(Exception):
    """The message can never be processed."""


def process_invoice(message):
    from invoices import tax, ledger

    try:
        rate = tax.rate_for(message["country"], message["category"])
    except tax.Unavailable as exc:
        raise TransientError(str(exc)) from exc
    except KeyError as exc:
        raise PermanentError(f"missing field {exc}") from exc
    ledger.issue_invoice(message["invoice_id"], rate)
