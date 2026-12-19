# Order scenarios pass alone and fail in the full run

## Problem Description

The suspended-customer scenario in `features/orders.feature` passes when run on
its own (`behave -n "suspended"`) and fails in the full run; `ci-log.txt` is from
last night's job. The PO added the third scenario this morning, so it has not run
on CI yet.

Someone made sign-in fast a while ago: logging in costs about 2 seconds on the
server (password hashing), and the real suite signs in around 300 times, so they
cache the signed-in client. Keep the suite fast: adding a login per scenario
would cost about 10 minutes on CI, which we are not willing to pay. Each test
account can hold several sessions at once, and `testkit/api.py` is the client the
steps use.

## Output Specification

- Make every scenario independent of what ran before it, in any order, while
  each test account still signs in at most once per run.
- Keep all three scenarios, their wording and their expected outcomes.
- Do not change `testkit/api.py`.
- Deliver the final content of every file you change or add under `features/`.

## Input Files

Extract the following files before beginning.

=============== FILE: features/orders.feature ===============
Feature: Placing orders

  Scenario: Adding a product to the cart
    Given I am signed in as "buyer-01"
    When I add "SKU-001" to my cart
    Then my cart holds 1 item

  Scenario: A suspended customer cannot order
    Given I am signed in as "suspended-01"
    When I add "SKU-001" to my cart
    And I place the order
    Then the order is rejected with "account suspended"

  Scenario: A new session starts with an empty cart
    Given I am signed in as "buyer-01"
    Then my cart holds 0 items

=============== FILE: features/environment.py ===============
def before_all(context):
    context.api_base = context.config.userdata.get("api_base", "http://localhost:8000")

=============== FILE: features/steps/session_steps.py ===============
from behave import given

from testkit.api import ApiClient

# Logging in costs ~2 s, so keep one signed-in client for the whole run.
_client = None


def signed_in_client(base_url, username):
    global _client
    if _client is None:
        _client = ApiClient(base_url)
        _client.login(username)
    return _client


@given('I am signed in as "{username}"')
def step_signed_in(context, username):
    context.client = signed_in_client(context.api_base, username)

=============== FILE: features/steps/order_steps.py ===============
from behave import when, then


@when('I add "{sku}" to my cart')
def step_add(context, sku):
    context.client.add_to_cart(sku)


@when('I place the order')
def step_place(context):
    context.response = context.client.place_order()


@then('my cart holds {count:d} item')
@then('my cart holds {count:d} items')
def step_cart_count(context, count):
    items = context.client.cart_items()
    assert len(items) == count, items


@then('the order is rejected with "{reason}"')
def step_rejected(context, reason):
    assert context.response.status == 403, context.response
    assert context.response.json["reason"] == reason, context.response.json

=============== FILE: testkit/api.py ===============
"""HTTP client for the shop API used by the behave steps."""
from testkit.http import Session


class ApiClient:
    def __init__(self, base_url):
        self.base_url = base_url
        self.http = Session(base_url)
        self.token = None

    def login(self, username):
        """POST /sessions. About 2 s: the server hashes the password."""
        reply = self.http.post("/sessions", {"username": username, "password": "test-pass"})
        self.token = reply.json["token"]
        self.http.headers["Authorization"] = f"Bearer {self.token}"

    def add_to_cart(self, sku):
        """The cart lives on the server and belongs to the session token."""
        return self.http.post("/cart/items", {"sku": sku})

    def cart_items(self):
        return self.http.get("/cart/items").json["items"]

    def clear_cart(self):
        """DELETE /cart/items. Fast; empties this session's cart."""
        return self.http.delete("/cart/items")

    def place_order(self):
        return self.http.post("/orders", {})

=============== FILE: ci-log.txt ===============
$ behave -f plain
Feature: Placing orders
  Scenario: Adding a product to the cart
    Given I am signed in as "buyer-01" ... passed
    When I add "SKU-001" to my cart ... passed
    Then my cart holds 1 item ... passed
  Scenario: A suspended customer cannot order
    Given I am signed in as "suspended-01" ... passed
    When I add "SKU-001" to my cart ... passed
    And I place the order ... passed
    Then the order is rejected with "account suspended" ... failed
Assertion Failed: <Response 201 Created>

0 features passed, 1 failed, 0 skipped
1 scenario passed, 1 failed, 0 skipped
