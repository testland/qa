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
