# Check the new returns feature against the suite before anyone writes code

## Problem Description

The PO wrote `features/returns.feature` for the returns work. Before anyone
writes step definitions for it I want to know where we stand: which of its
scenarios our suite already covers (so we don't build them twice), which need
only some new step code, and which are entirely new.

The existing features and all of their step definitions are below. The suite
runs with cucumber-js.

## Output Specification

Write `coverage.md` with:

- a verdict for each scenario in `features/returns.feature`, pointing at the
  existing scenario where it overlaps;
- the exact list of sentences that need new step definitions, each listed once.

Do not write any step definitions yet, and do not change any feature file.

## Input Files

Extract the following files before beginning.

=============== FILE: features/returns.feature ===============
Feature: Returns

  Background:
    Given a signed-in customer

  Scenario: A dispatched order cannot be cancelled from the returns page
    Given the customer has a dispatched order
    When the customer cancels the order
    Then the cancellation is refused

  Scenario: Delivery opens the return window
    Given the customer has a dispatched order
    When the order is marked as delivered
    Then the return deadline is shown

  Scenario: Returns are refused after the deadline
    Given the customer has a delivered order
    And the return deadline has passed
    When the customer starts a return
    Then the return is refused

  Scenario: Delivered orders keep their review link during a return
    Given the customer has a dispatched order
    And the order is marked as delivered
    When the customer starts a return
    Then a review link is shown

=============== FILE: features/cancellation.feature ===============
Feature: Order cancellation

  Background:
    Given a signed-in customer

  Scenario: An unshipped order can be cancelled
    Given the customer has an unshipped order
    When the customer cancels the order
    Then the order status is "Cancelled"
    And a refund is issued to the original card

  Scenario: A dispatched order cannot be cancelled
    Given the customer has a dispatched order
    When the customer cancels the order
    Then the cancellation is refused

=============== FILE: features/delivery.feature ===============
Feature: Delivery tracking

  Background:
    Given a signed-in customer

  Scenario: Delivered orders show the delivery date
    Given the customer has a dispatched order
    And the order is marked as delivered
    When the customer opens the order
    Then the delivery date is shown

  Scenario: Delivered orders can be reviewed
    Given the customer has a dispatched order
    And the order is marked as delivered
    When the customer opens the order
    Then a review link is shown

=============== FILE: features/step_definitions/orders.steps.js ===============
const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('a signed-in customer', async function () {
  this.customer = await this.api.createSignedInCustomer();
});

Given('the customer has an unshipped order', async function () {
  this.order = await this.api.createOrder(this.customer, { status: 'Paid' });
});

Given('the customer has a dispatched order', async function () {
  this.order = await this.api.createOrder(this.customer, { status: 'Dispatched' });
});

Given('the order is marked as delivered', async function () {
  await this.api.markDelivered(this.order.id);
});

When('the customer cancels the order', async function () {
  this.result = await this.api.cancel(this.customer, this.order.id);
});

When('the customer opens the order', async function () {
  await this.api.viewOrder(this.customer, this.order.id);
});

Then('the order status is {string}', async function (status) {
  assert.equal((await this.api.getOrder(this.order.id)).status, status);
});

Then('a refund is issued to the original card', async function () {
  assert.ok(await this.api.refundExists(this.order.id, 'card'));
});

Then('the cancellation is refused', function () {
  assert.equal(this.result.accepted, false);
});

Then('the delivery date is shown', async function () {
  assert.ok((await this.api.viewOrder(this.customer, this.order.id)).deliveredOn);
});

Then('a review link is shown', async function () {
  assert.ok((await this.api.viewOrder(this.customer, this.order.id)).reviewUrl);
});
