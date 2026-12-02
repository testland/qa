class FakeGateway:
    """In-memory gateway. `outcomes` is consumed one per call: a reference
    string is returned, an exception instance is raised."""

    def __init__(self, outcomes):
        self.outcomes = list(outcomes)
        self.calls = []

    def transfer(self, account, amount_cents, idempotency_key):
        self.calls.append((account, amount_cents, idempotency_key))
        outcome = self.outcomes.pop(0)
        if isinstance(outcome, Exception):
            raise outcome
        return outcome


class FakeLedger:
    def __init__(self):
        self.rows = []

    def record(self, payout_id, status, reference=None):
        self.rows.append((payout_id, status, reference))
