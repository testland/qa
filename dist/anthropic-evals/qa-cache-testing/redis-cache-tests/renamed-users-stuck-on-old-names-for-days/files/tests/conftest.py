import pytest


class FakeRedis:
    """Dict-backed stand-in so unit tests run without a server."""

    def __init__(self):
        self.data = {}

    def get(self, key):
        return self.data.get(key)

    def set(self, key, value, ex=None):
        self.data[key] = value
        return True

    def delete(self, *keys):
        return sum(1 for k in keys if self.data.pop(k, None) is not None)


class FakeDB:
    def __init__(self):
        self.profiles = {7: {"id": 7, "name": "Ada", "last_login": None}}
        self.loads = 0

    def load_profile(self, user_id):
        self.loads += 1
        return dict(self.profiles[user_id])

    def set_last_login(self, user_id, at):
        self.profiles[user_id]["last_login"] = at


@pytest.fixture
def r():
    return FakeRedis()


@pytest.fixture
def db():
    return FakeDB()
