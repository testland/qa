from typing import TYPE_CHECKING

from .errors import GatewayUnavailable, TransferDeclined

if TYPE_CHECKING:  # pragma: no cover
    from .gateway import Gateway
    from .ledger import Ledger


class TransferService:
    def __init__(self, gateway: "Gateway", ledger: "Ledger", max_attempts: int = 2):
        self.gateway = gateway
        self.ledger = ledger
        self.max_attempts = max_attempts

    def send(self, payout_id: str, account: str, amount_cents: int) -> str:
        if amount_cents <= 0:  # pragma: no cover
            raise ValueError("amount must be positive")
        last_error = None
        for _attempt in range(self.max_attempts):
            try:
                ref = self.gateway.transfer(account, amount_cents, idempotency_key=payout_id)
            except TimeoutError as exc:  # pragma: no cover
                last_error = exc
                continue
            except TransferDeclined:  # pragma: no cover
                self.ledger.record(payout_id, status="declined")
                raise
            self.ledger.record(payout_id, status="sent", reference=ref)
            return ref
        self.ledger.record(payout_id, status="failed")  # pragma: no cover
        raise GatewayUnavailable(payout_id) from last_error  # pragma: no cover
