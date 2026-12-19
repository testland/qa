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
