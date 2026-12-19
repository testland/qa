# Clean up the step definitions before the new joiners start

## Problem Description

Three new engineers join the QA team next week, and our Cucumber step code is
not something I want to hand them. Everyone added steps to their own file
(`kp.steps.js`, `mr.steps.js`, `tj.steps.js`, by the author's initials), so
nobody can find anything, and we now have four different sentences for "a normal
user is signed in". New people will copy whichever one they see first.

The suite runs with cucumber-js and loads every file under
`features/step_definitions/`.

## Output Specification

- Clean up the step definitions so there is one sentence for each thing, files
  that someone new can navigate, and something a new joiner reads before adding
  a step.
- Update the feature files to match. Every scenario must still run and mean the
  same thing.
- Deliver the final content of every file you add, change, or delete (say which
  are deleted).

## Input Files

Extract the following files before beginning.

=============== FILE: features/step_definitions/kp.steps.js ===============
const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('a user is logged in', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

When('the user adds {string} to the basket', async function (sku) {
  await this.shop.addToBasket(this.user, sku);
});

Then('the basket contains {int} item(s)', async function (count) {
  assert.equal(await this.shop.basketCount(this.user), count);
});

=============== FILE: features/step_definitions/mr.steps.js ===============
const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('the user is logged in', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

Given('I am logged in', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

When('the user places an order for {string}', async function (sku) {
  this.order = await this.shop.placeOrder(this.user, sku);
});

Then('the order status is {string}', async function (status) {
  assert.equal((await this.shop.getOrder(this.order.id)).status, status);
});

=============== FILE: features/step_definitions/tj.steps.js ===============
const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('an authenticated user', async function () {
  this.user = await this.shop.createUser({ role: 'customer' });
  await this.shop.signIn(this.user);
});

Given('an admin is logged in', async function () {
  this.user = await this.shop.createUser({ role: 'admin' });
  await this.shop.signIn(this.user);
});

When('the admin refunds the order', async function () {
  this.refund = await this.shop.refund(this.user, this.order.id);
});

Then('the profile shows the email address', async function () {
  assert.ok((await this.shop.profile(this.user)).email);
});

=============== FILE: features/basket.feature ===============
Feature: Basket

  Background:
    Given a user is logged in

  Scenario: Adding one product
    When the user adds "SKU-001" to the basket
    Then the basket contains 1 item

  Scenario: Adding two products
    Given the user adds "SKU-001" to the basket
    When the user adds "SKU-002" to the basket
    Then the basket contains 2 items

=============== FILE: features/orders.feature ===============
Feature: Orders

  Scenario: A paid order is confirmed
    Given a user is logged in
    When the user places an order for "SKU-001"
    Then the order status is "Paid"

  Scenario: An order for an unknown product is rejected
    Given a user is logged in
    When the user places an order for "SKU-404"
    Then the order status is "Rejected"

  Scenario: An admin can refund an order
    Given an authenticated user
    And the user places an order for "SKU-001"
    And an admin is logged in
    When the admin refunds the order
    Then the order status is "Refunded"

=============== FILE: features/profile.feature ===============
Feature: Profile

  Background:
    Given the profile service is reachable
    And I am logged in

  Scenario: The profile shows the email address
    Then the profile shows the email address

=============== FILE: features/returns.feature ===============
Feature: Returns

  Scenario: A paid order can be returned
    Given the user is logged in
    And the user places an order for "SKU-001"
    When the user starts a return
    Then the order status is "Return requested"

=============== FILE: features/step_definitions/support.steps.js ===============
const { Given, When } = require('@cucumber/cucumber');

Given('the profile service is reachable', async function () {
  await this.shop.ping('profile');
});

When('the user starts a return', async function () {
  this.ret = await this.shop.startReturn(this.user, this.order.id);
});
