class Gateway:
    """Interface implemented by the bank adapters in payouts.adapters."""

    def transfer(self, account, amount_cents, idempotency_key):
        raise NotImplementedError  # pragma: no cover
