# One-line suite verdict for the VP, and whether cutting the browser tests fixes it

## Problem Description

Our VP of Engineering wants the billing service's test suite back on the mix
we documented (`docs/testing.md`) by the end of the quarter, and has asked for
two things by Friday: a one-line health verdict on the suite as it stands, and
a yes or no on whether deleting the four Selenium browser tests gets the
end-to-end share down to target.

All tests live flat in `tests/` and run with plain `pytest`; we have never used
markers. `inventory/test-files.tsv` lists every test file with its imports and
the fixtures it requests, `tests/conftest.py` holds the shared fixtures, and
`ci/flaky-by-file.csv` counts, per file, how many of the last 120 main-branch
runs failed first and passed on re-run.

## Output Specification

Write `audit/suite-health.md`: the verdict line for the VP, the evidence behind
it, and the answer on the Selenium tests. Do not change anything under
`tests/`, `inventory/`, `ci/` or `docs/`.

## Input Files

Extract the following files before beginning.

=============== FILE: docs/testing.md ===============
# Testing at billing-service

Target mix, by number of test files: 70% unit, 20% integration, 10% end-to-end.

=============== FILE: tests/conftest.py ===============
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

=============== FILE: inventory/test-files.tsv ===============
path	imports	fixtures
tests/test_pricing.py	billing.pricing	-
tests/test_tax.py	billing.tax	-
tests/test_money.py	billing.money	-
tests/test_discounts.py	billing.discounts	-
tests/test_proration.py	billing.proration	-
tests/test_dates.py	billing.util.dates	-
tests/test_permissions.py	billing.auth.permissions	-
tests/test_validators.py	billing.validators	-
tests/test_invoice_repo.py	sqlalchemy, billing.db.invoices	db_session
tests/test_ledger_repo.py	sqlalchemy, billing.db.ledger	db_session
tests/test_outbox.py	sqlalchemy, billing.outbox	db_session
tests/test_api_invoices.py	sqlalchemy	api_client, db_session
tests/test_api_payments.py	-	api_client
tests/test_api_refunds.py	sqlalchemy	api_client, db_session
tests/test_api_customers.py	-	api_client
tests/test_api_plans.py	-	api_client
tests/test_api_coupons.py	-	api_client
tests/test_api_webhooks.py	-	api_client
tests/test_api_auth.py	-	api_client
tests/test_api_usage.py	sqlalchemy	api_client, db_session
tests/test_api_health.py	-	api_client
tests/test_ui_checkout.py	selenium	browser
tests/test_ui_login.py	selenium	browser
tests/test_ui_invoices.py	selenium	browser
tests/test_ui_account.py	selenium	browser

=============== FILE: ci/flaky-by-file.csv ===============
file,runs,failed_then_passed
tests/test_ui_checkout.py,120,14
tests/test_ui_login.py,120,6
tests/test_ui_invoices.py,120,9
tests/test_ui_account.py,120,3
tests/test_api_payments.py,120,7
tests/test_api_webhooks.py,120,5
tests/test_invoice_repo.py,120,1
