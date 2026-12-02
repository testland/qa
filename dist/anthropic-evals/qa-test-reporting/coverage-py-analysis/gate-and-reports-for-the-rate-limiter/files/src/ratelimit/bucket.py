import time


class TokenBucket:
    """Per-client token bucket used by the gateway."""

    def __init__(self, capacity, refill_per_second, now=None):
        if capacity <= 0:
            raise ValueError("capacity must be positive")
        self.capacity = capacity
        self.refill_per_second = refill_per_second
        self.tokens = float(capacity)
        self.updated_at = time.monotonic() if now is None else now

    def _refill(self, now):
        elapsed = now - self.updated_at
        if elapsed > 0:
            self.tokens = min(self.capacity, self.tokens + elapsed * self.refill_per_second)
            self.updated_at = now

    def try_take(self, cost=1, now=None):
        now = time.monotonic() if now is None else now
        self._refill(now)
        if cost <= self.tokens:
            self.tokens -= cost
            return True
        return False

    def retry_after(self, cost=1, now=None):
        """Seconds until `cost` tokens are available (sent as Retry-After)."""
        now = time.monotonic() if now is None else now
        self._refill(now)
        missing = cost - self.tokens
        if missing <= 0:
            return 0.0
        if self.refill_per_second == 0:
            return float("inf")
        return missing / self.refill_per_second
