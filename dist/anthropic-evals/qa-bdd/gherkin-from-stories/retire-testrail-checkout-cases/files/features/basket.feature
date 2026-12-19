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
