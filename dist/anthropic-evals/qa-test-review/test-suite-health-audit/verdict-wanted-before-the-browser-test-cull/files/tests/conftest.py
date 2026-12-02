import os

import pytest
import requests
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session


class RemoteClient:
    """Talks to a deployed billing-service over real HTTP."""

    def __init__(self, base_url):
        self.base_url = base_url.rstrip("/")
        self.http = requests.Session()

    def get(self, path, **kw):
        return self.http.get(self.base_url + path, **kw)

    def post(self, path, **kw):
        return self.http.post(self.base_url + path, **kw)


@pytest.fixture
def api_client():
    # TARGET_URL set: hit that deployment. Unset: run the app in-process.
    target = os.environ.get("TARGET_URL")
    if target:
        return RemoteClient(target)
    from billing.main import app
    return TestClient(app)


@pytest.fixture
def db_session():
    engine = create_engine(os.environ["DATABASE_URL"])
    with Session(engine) as session:
        yield session
        session.rollback()


@pytest.fixture
def browser():
    from selenium import webdriver
    driver = webdriver.Chrome()
    yield driver
    driver.quit()
