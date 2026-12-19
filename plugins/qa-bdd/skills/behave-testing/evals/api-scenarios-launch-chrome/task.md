# Every behave scenario starts Chrome, including the API-only ones

## Problem Description

Our behave job on CI takes about 19 minutes for 140 scenarios, and most of that
is Chrome. `features/environment.py` launches a browser before every scenario,
but roughly two thirds of the scenarios only talk to the HTTP API and never touch
the browser. A launch costs about 4 seconds on the CI runners.

The scenarios that drive the browser are tagged `@ui`. The files below are a
representative slice of the suite: one API-only feature, one browser feature and
one feature that mixes both kinds.

## Output Specification

Change `features/environment.py` so that only the scenarios that drive the
browser get one.

- Every scenario that uses `context.browser` today must still get a browser, and
  the browser must be closed after use even when the scenario fails.
- API-only scenarios must not launch Chrome, and the hooks must not raise for them.
- Every scenario still gets a fresh `context.api` client, as it does now.
- Do not edit the `.feature` files or the step modules; the change belongs in the
  hooks.

## Input Files

Extract the following files before beginning.

=============== FILE: features/environment.py ===============
from testkit.api import ApiClient
from testkit.browser import launch_browser


def before_all(context):
    context.api_base = context.config.userdata.get("api_base", "http://localhost:8000")
    context.web_base = context.config.userdata.get("web_base", "http://localhost:3000")


def before_scenario(context, scenario):
    context.api = ApiClient(context.api_base)
    context.browser = launch_browser(headless=True)


def after_scenario(context, scenario):
    context.browser.quit()
    context.api.close()

=============== FILE: features/orders_api.feature ===============
Feature: Orders API

  Scenario: Placing an order returns its number
    Given a customer account "api-buyer"
    When the customer places an order for "SKU-001"
    Then the response status is 201
    And the response contains an order number

  Scenario: Unknown products are rejected
    Given a customer account "api-buyer"
    When the customer places an order for "SKU-999"
    Then the response status is 422

=============== FILE: features/checkout.feature ===============
@ui
Feature: Checkout in the browser

  Scenario: A guest sees the basket total
    Given the shop home page is open
    When the visitor adds "SKU-001" to the basket
    Then the basket shows a total of "24.99"

  Scenario: A signed-in customer reaches the payment step
    Given the customer "web-buyer" is signed in on the site
    When the customer goes to checkout
    Then the payment step is shown

=============== FILE: features/account.feature ===============
Feature: Account

  @ui
  Scenario: The profile page shows the email address
    Given the customer "web-buyer" is signed in on the site
    When the customer opens the profile page
    Then the page shows "web-buyer@example.test"

  Scenario: A password reset issues a token
    Given a customer account "api-buyer"
    When a password reset is requested for "api-buyer"
    Then the response status is 202

=============== FILE: features/steps/ui_steps.py ===============
from behave import given, when, then


@given('the shop home page is open')
def step_home_open(context):
    context.page = context.browser.new_page()
    context.page.goto(context.web_base)


@given('the customer "{username}" is signed in on the site')
def step_signed_in_on_site(context, username):
    context.page = context.browser.new_page()
    context.page.sign_in(context.web_base, username)


@when('the visitor adds "{sku}" to the basket')
def step_visitor_adds(context, sku):
    context.page.add_to_basket(sku)


@when('the customer goes to checkout')
def step_checkout(context):
    context.page.click_text("Checkout")


@when('the customer opens the profile page')
def step_profile(context):
    context.page.goto(context.web_base + "/account/profile")


@then('the basket shows a total of "{total}"')
def step_basket_total(context, total):
    assert context.page.text_of("basket-total") == total


@then('the payment step is shown')
def step_payment_shown(context):
    assert context.page.is_visible("payment-step")


@then('the page shows "{text}"')
def step_page_shows(context, text):
    assert text in context.page.body_text()

=============== FILE: features/steps/api_steps.py ===============
from behave import given, when, then


@given('a customer account "{username}"')
def step_account(context, username):
    context.customer = context.api.ensure_customer(username)


@when('the customer places an order for "{sku}"')
def step_place_order(context, sku):
    context.response = context.api.post("/orders", {"sku": sku, "customer": context.customer.id})


@when('a password reset is requested for "{username}"')
def step_reset(context, username):
    context.response = context.api.post("/password-resets", {"username": username})


@then('the response status is {status:d}')
def step_status(context, status):
    assert context.response.status == status, context.response


@then('the response contains an order number')
def step_order_number(context):
    assert context.response.json.get("orderNumber")

=============== FILE: testkit/browser.py ===============
"""Thin wrapper over the team's browser driver."""


def launch_browser(headless=True):
    """Start a Chrome instance. Takes about 4 s on the CI runners.

    The returned object has new_page() and quit().
    """
    from testkit._driver import Chrome

    return Chrome(headless=headless)
