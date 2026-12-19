# Write the LOY-88 acceptance tests before development starts

## Problem Description

Product signed off the acceptance criteria for LOY-88 (loyalty points) this
morning; they are in `stories/LOY-88.md`. Our process is in
`docs/acceptance-process.md`: the acceptance tests for a story are written before
the developers start, and the developers pick up from whatever the run shows is
left to do. They start on Monday.

The suite runs with behave. `features/checkout.feature` and
`features/steps/checkout_steps.py` are the existing checkout tests;
`features/steps/gift_card_steps.py` is what we wrote for the previous story
before its development started.

## Output Specification

- `features/loyalty.feature` covering LOY-88.
- `features/steps/loyalty_steps.py` with the step code the developers will
  complete.
- `docs/LOY-88-acceptance.md` for the QA lead, who signs the story off criterion
  by criterion in the pull request.

## Input Files

Extract the following files before beginning.

=============== FILE: stories/LOY-88.md ===============
# LOY-88 Loyalty points

As a member
I want to earn points when I shop and spend them at checkout
So that I am rewarded for coming back

## Acceptance criteria

- AC-88.1: A member earns 1 point for each whole £1 of the basket subtotal. The
  delivery charge earns no points.
- AC-88.2: An order paid entirely with points earns no points.
- AC-88.3: Points are redeemed in blocks of 100; each block takes £1 off the
  subtotal.
- AC-88.4: Redeeming more points than the member holds is refused with the
  message "Not enough points".
- AC-88.5: The order confirmation shows the member's new points balance.

=============== FILE: docs/acceptance-process.md ===============
# Acceptance tests

- Acceptance tests for a story are written from its signed-off criteria before
  development starts.
- Developers work from what the run reports as not done yet.
- The story is done when its acceptance tests pass on CI.
- The QA lead signs a story off by checking each criterion's test in the PR.

=============== FILE: features/checkout.feature ===============
Feature: Checkout

  Background:
    Given a signed-in member "M-100"

  Scenario: Delivery is charged on small orders
    Given the basket subtotal is £20.00
    And the delivery charge is £3.95
    When the member checks out
    Then the order total is £23.95

=============== FILE: features/steps/checkout_steps.py ===============
from behave import given, when, then

from shop.testing import Shop


@given('a signed-in member "{member_id}"')
def step_signed_in_member(context, member_id):
    context.shop = Shop()
    context.member = context.shop.sign_in(member_id)


@given('the basket subtotal is £{amount:f}')
def step_subtotal(context, amount):
    context.shop.set_basket_subtotal(context.member, amount)


@given('the delivery charge is £{amount:f}')
def step_delivery(context, amount):
    context.shop.set_delivery_charge(amount)


@when('the member checks out')
def step_checkout(context):
    context.order = context.shop.checkout(context.member)


@then('the order total is £{amount:f}')
def step_order_total(context, amount):
    assert context.order.total == amount, context.order.total

=============== FILE: features/steps/gift_card_steps.py ===============
# GC-41: written before development started; developers fill these in.
from behave import given, then


@given('the member has a gift card worth £{amount:f}')
def step_gift_card(context, amount):
    pass  # TODO GC-41


@then('the gift card balance is £{amount:f}')
def step_gift_card_balance(context, amount):
    pass  # TODO GC-41

=============== FILE: .github/workflows/acceptance.yml ===============
name: acceptance

on:
  pull_request:
  push:
    branches: [main]

jobs:
  behave:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install -r requirements-test.txt
      - run: behave --tags="not @wip" --junit --junit-directory reports/junit
