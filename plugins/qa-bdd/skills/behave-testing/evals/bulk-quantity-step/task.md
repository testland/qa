# Wire up the bulk-order scenarios the PO added

## Problem Description

The PO added `features/bulk_orders.feature` for the new bulk discount: 15% off a
cart line once it reaches 10 units. The discount is already implemented in
`shop/cart.py` (merged yesterday with its own unit tests), so this is only about
the behave side.

The new scenarios need a way to put several units of one product into the cart.
The existing cart scenarios in `features/cart.feature` pass today and must keep
passing.

## Output Specification

- Add the step code the bulk-order scenarios need, so that both feature files run
  together in one `behave` invocation.
- Both feature files keep their scenarios and their expected totals. You may
  adjust step sentences in the feature files only if every scenario still says
  the same thing.
- Do not change `shop/cart.py`.
- In your answer, show the final content of every step module you changed or added.

## Input Files

Extract the following files before beginning.

=============== FILE: shop/cart.py ===============
CATALOG = {"BOOK-001": 24.99, "PEN-014": 1.50, "MUG-220": 8.00}
BULK_THRESHOLD = 10
BULK_DISCOUNT = 0.15


class Cart:
    def __init__(self):
        self.lines = {}

    def add(self, sku, qty=1):
        if sku not in CATALOG:
            raise KeyError(f"unknown SKU {sku}")
        self.lines[sku] = self.lines.get(sku, 0) + qty

    def total(self):
        total = 0.0
        for sku, qty in self.lines.items():
            line = CATALOG[sku] * qty
            if qty >= BULK_THRESHOLD:
                line *= 1 - BULK_DISCOUNT
            total += line
        return round(total, 2)

=============== FILE: features/steps/cart_steps.py ===============
from behave import given, then

from shop.cart import Cart


@given('an empty cart')
def step_empty_cart(context):
    context.cart = Cart()


@given('the cart contains {sku}')
def step_cart_contains(context, sku):
    context.cart.add(sku)


@then('the number of cart lines is {count:d}')
def step_line_count(context, count):
    assert len(context.cart.lines) == count, context.cart.lines


@then('the cart total is {amount:f}')
def step_total(context, amount):
    assert context.cart.total() == amount, context.cart.total()

=============== FILE: features/cart.feature ===============
Feature: Cart

  Scenario: One book
    Given an empty cart
    And the cart contains BOOK-001
    Then the number of cart lines is 1
    And the cart total is 24.99

  Scenario: A book and a pen
    Given an empty cart
    And the cart contains BOOK-001
    And the cart contains PEN-014
    Then the number of cart lines is 2
    And the cart total is 26.49

=============== FILE: features/bulk_orders.feature ===============
Feature: Bulk orders

  Scenario: Ten mugs get the bulk discount
    Given an empty cart
    And the cart contains 10 of MUG-220
    Then the number of cart lines is 1
    And the cart total is 68.00

  Scenario: Nine mugs do not
    Given an empty cart
    And the cart contains 9 of MUG-220
    Then the cart total is 72.00

  Scenario: The discount applies per line
    Given an empty cart
    And the cart contains 12 of MUG-220
    And the cart contains PEN-014
    Then the number of cart lines is 2
    And the cart total is 83.10

=============== FILE: behave.ini ===============
[behave]
format = progress
