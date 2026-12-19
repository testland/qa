class FakeBroker:
    def __init__(self):
        self.published = []

    def publish(self, topic, message):
        self.published.append((topic, message))

    def ids(self):
        return [m["id"] for _, m in self.published]


class FakePsp:
    def __init__(self):
        self.captures = []

    def capture(self, order_id, amount_cents):
        self.captures.append((order_id, amount_cents))
