# Move three TestRail checkout cases into the BDD suite

## Problem Description

We're retiring the manual checkout cases in TestRail and running them as part of
the Cucumber suite instead. The first three are exported in
`manual/testrail-checkout.md`. The suite's existing basket feature and its step
definitions are included so you can see what we already have.

## Output Specification

- Write `features/checkout.feature` covering the three cases.
- In your answer, list every sentence in it that does not yet have a step
  definition.
- Do not change the existing feature or step definition files.

## Input Files

Extract the following files before beginning.

=============== FILE: manual/testrail-checkout.md ===============
# TestRail export: Checkout (3 cases)

## C101 Add a product to the basket
Preconditions: test user is logged in.

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Navigate to /products/sku-001 | Product page for "Desk lamp" is shown |
| 2 | Click the "Add to basket" button | Basket badge in the header shows 1 |
| 3 | Click the basket icon | Basket lists "Desk lamp", qty 1, £24.99 |

## C102 Order delivered to Germany is charged German VAT
Preconditions: none.

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Open /login, type the test user's email and password, click "Sign in" | Account menu shows the user's name |
| 2 | Add SKU-001 to the basket (as in C101) | Badge shows 1 |
| 3 | Click "Checkout" | Checkout page opens |
| 4 | Select "Germany" from the Country dropdown | VAT line shows 19% |
| 5 | Click "Place order" | Confirmation page shows an order number. Note the number. |
| 6 | Open My account > Orders | The noted order is listed with status "Paid" |

## C103 An empty basket cannot be checked out
Preconditions: test user is logged in; basket is empty.

| # | Step | Expected result |
|---|------|-----------------|
| 1 | Click the basket icon | Basket page says "Your basket is empty" |
| 2 | Hover the "Checkout" button | Button is greyed out and cannot be clicked |

=============== FILE: features/basket.feature ===============
Feature: Basket

  Background:
    Given the customer is signed in

  Scenario: Adding the same product twice
    Given the customer adds "SKU-001" to the basket
    When the customer adds "SKU-001" to the basket
    Then the basket contains 2 items
    And the basket line "Desk lamp" costs "£49.98"

  Scenario: Removing the last item
    Given the customer adds "SKU-002" to the basket
    When the customer removes "SKU-002" from the basket
    Then the basket is empty

=============== FILE: features/step_definitions/basket.steps.js ===============
const assert = require('node:assert/strict');
const { Given, When, Then } = require('@cucumber/cucumber');

Given('the customer is signed in', async function () {
  this.customer = await this.shop.signIn('checkout-user@example.test');
});

When('the customer adds {string} to the basket', async function (sku) {
  await this.shop.addToBasket(sku);
});

When('the customer removes {string} from the basket', async function (sku) {
  await this.shop.removeFromBasket(sku);
});

Then('the basket contains {int} item(s)', async function (count) {
  assert.equal(await this.shop.basketCount(), count);
});

Then('the basket line {string} costs {string}', async function (name, price) {
  assert.equal(await this.shop.basketLinePrice(name), price);
});

Then('the basket is empty', async function () {
  assert.equal(await this.shop.basketCount(), 0);
});
