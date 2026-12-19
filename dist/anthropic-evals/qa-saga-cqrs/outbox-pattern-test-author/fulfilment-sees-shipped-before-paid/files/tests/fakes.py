class FakeBroker:
    def __init__(self):
        self.published = []

    def publish(self, topic, key, message):
        self.published.append((topic, key, message))

    def types_for(self, key):
        return [m["type"] for _, k, m in self.published if k == key]
