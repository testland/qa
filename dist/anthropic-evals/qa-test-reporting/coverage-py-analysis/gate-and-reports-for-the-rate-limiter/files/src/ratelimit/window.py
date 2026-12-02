from collections import deque
from typing import TYPE_CHECKING

if TYPE_CHECKING:  # pragma: no cover
    from collections.abc import Iterable


class SlidingWindow:
    """Counts events in the last `span` seconds."""

    def __init__(self, limit, span):
        self.limit = limit
        self.span = span
        self._events = deque()

    def _evict(self, now):
        while self._events and self._events[0] <= now - self.span:
            self._events.popleft()

    def allow(self, now):
        self._evict(now)
        if len(self._events) < self.limit:
            self._events.append(now)
            return True
        return False

    def load(self, timestamps: "Iterable[float]"):
        for ts in sorted(timestamps):
            self._events.append(ts)

    def reset(self):
        self._events.clear()
