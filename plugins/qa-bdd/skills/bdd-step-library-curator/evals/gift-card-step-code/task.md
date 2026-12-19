# Write the step code for the gift-card feature

## Problem Description

The PO added `features/gift_cards.feature` for the gift-card payment work, and it
needs step definitions before the developers can use it. The suite runs with
cucumber-js; the existing step definitions are under
`features/step_definitions/`, and the team keeps an index of them in
`features/step_definitions/README.md`.

The PO is fine with us adjusting the wording of her scenarios as long as each one
still says the same thing.

## Output Specification

- Make every line of `features/gift_cards.feature` run: add or change step
  definition files under `features/step_definitions/`, and adjust the feature's
  wording if you decide to.
- Deliver the final content of every file you change or add.
- Do not change `features/checkout.feature`.

## Input Files

Extract the following files before beginning.

=============== FILE: features/gift_cards.feature ===============
Feature: Paying with gift cards

  Scenario: A gift card covers the whole order
    Given the shopper is logged in
    And their basket holds 2 items worth £30.00
    And they own gift card "GC-100" with a balance of £50.00
    When they pay with gift card "GC-100"
    Then the order is confirmed
    And gift card "GC-100" has a balance of £20.00

  Scenario: A gift card covers part of the order
    Given the shopper is logged in
    And their basket holds 3 items worth £80.00
    And they own gift card "GC-200" with a balance of £50.00
    When they pay with gift card "GC-200" and a card for the rest
    Then the order is confirmed
    And the card is charged £30.00

=============== FILE: features/checkout.feature ===============
Feature: Checkout

  Background:
    Given a signed-in customer

  Scenario: Paying by card
    Given the basket contains 2 items worth £30.00
    When the customer pays by card
    Then the order is confirmed
    And the card is charged £30.00

=============== FILE: features/step_definitions/README.md ===============
# Step library

Search here before adding a step. Grouped by domain.

## Accounts (accounts.steps.js)
- `a signed-in customer`: creates a customer and signs them in; sets this.customer.

## Basket (basket.steps.js)
- `the basket contains {int} item(s) worth £{float}`: seeds the signed-in customer's basket.

## Payment (payment.steps.js)
- `the customer pays by card`: pays the basket with the test card.
- `the order is confirmed`: asserts the last payment produced a confirmed order.
- `the card is charged £{float}`: asserts the test card was charged that amount.

=============== FILE: features/step_definitions/accounts.steps.js ===============
const { Given } = require('@cucumber/cucumber');

Given('a signed-in customer', async function () {
  this.customer = await this.shop.createCustomer();
  await this.shop.signIn(this.customer);
});

=============== FILE: features/step_definitions/basket.steps.js ===============
const { Given } = require('@cucumber/cucumber');

Given('the basket contains {int} item(s) worth £{float}', async function (count, total) {
  await this.shop.seedBasket(this.customer, { count, total });
});

=============== FILE: features/step_definitions/payment.steps.js ===============
const assert = require('node:assert/strict');
const { When, Then } = require('@cucumber/cucumber');

When('the customer pays by card', async function () {
  this.payment = await this.shop.pay(this.customer, { card: 'test-visa' });
});

Then('the order is confirmed', function () {
  assert.equal(this.payment.order.status, 'confirmed');
});

Then('the card is charged £{float}', async function (amount) {
  assert.equal(await this.shop.cardCharged(this.payment, 'test-visa'), amount);
});

=============== FILE: shop-api.md ===============
# Test shop API (available as this.shop in step definitions)

- createCustomer(), signIn(customer)
- seedBasket(customer, { count, total })
- issueGiftCard(customer, { code, balance })
- giftCardBalance(code) -> number
- pay(customer, { card?, giftCard? }) -> { order: { status } }
  With both card and giftCard, the gift card is used first and the card pays the rest.
- cardCharged(payment, card) -> number
