import pytest


class FakeMessages:
    def __init__(self):
        self.sent = []

    def create(self, **kwargs):
        self.sent.append(kwargs)
        return type("Message", (), {"sid": f"SM{len(self.sent):032d}"})()


class FakeClient:
    def __init__(self):
        self.messages = FakeMessages()


@pytest.fixture
def client():
    return FakeClient()
