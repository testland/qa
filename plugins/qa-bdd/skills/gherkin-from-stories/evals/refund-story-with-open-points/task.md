# Turn the self-service refunds story into a feature file

## Problem Description

PAY-231 (self-service refunds) is in this sprint. The developers start binding its
scenarios on Monday, so I need the feature file before then. The story and the
notes from refinement are in `stories/PAY-231.md`.

Our step library is listed in `docs/step-library.md`; every sentence there
already has step code. `features/orders.feature` is an example of how our
existing features read.

## Output Specification

- Write `features/refunds.feature` covering PAY-231.
- Anything the developers or the PO need to know about it goes in your answer.

## Input Files

Extract the following files before beginning.

=============== FILE: stories/PAY-231.md ===============
# PAY-231 Self-service refunds

As a customer
I want to request a refund for an item from my order page
So that I don't have to contact support for routine refunds

## Acceptance criteria

1. A customer can request a refund for any delivered item on their order.
2. The refund is paid back to the card used for the order.
3. If that card has expired since the order, the refund is issued as store
   credit instead.
4. Refunds above the approval limit are held until a support agent approves them.
5. Items bought in the clearance sale cannot be refunded.
6. Requests made outside the return window are declined.

## Notes from refinement

- Store credit shows in the account balance immediately.
- A customer can refund part of a line, e.g. 1 of 3 identical items.
- The refund amount is the price paid for the item; delivery is not refunded.

=============== FILE: docs/step-library.md ===============
# Step library

Every sentence below has step code. `<...>` marks a parameter.

| Sentence | Notes |
|---|---|
| Given a signed-in customer | Creates a customer and signs them in. |
| Given the customer has a delivered order "<id>" containing: | Data table: sku, name, qty, price. Paid by card ending 4242. Delivered today. |
| Given the card used for order "<id>" has since expired | |
| Given the item "<sku>" on order "<id>" was bought in the clearance sale | |
| When the customer opens order "<id>" | |
| Then the order shows <n> items | |
| Then the order total is <amount> | |
| Then the card ending <digits> is refunded <amount> | Asserts a refund to that card. |
| Then the account balance shows <amount> store credit | |

=============== FILE: features/orders.feature ===============
Feature: Order history

  As a customer
  I want to see what I ordered and what it cost
  So that I can check my purchases

  Background:
    Given a signed-in customer

  Scenario: A delivered order shows its items
    Given the customer has a delivered order "ORD-1001" containing:
      | sku     | name      | qty | price |
      | SKU-001 | Desk lamp | 1   | 24.99 |
      | SKU-002 | Lamp bulb | 2   | 3.50  |
    When the customer opens order "ORD-1001"
    Then the order shows 3 items
    And the order total is 31.99
