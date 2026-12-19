Feature: Placing orders

  Scenario: Adding a product to the cart
    Given I am signed in as "buyer-01"
    When I add "SKU-001" to my cart
    Then my cart holds 1 item

  Scenario: A suspended customer cannot order
    Given I am signed in as "suspended-01"
    When I add "SKU-001" to my cart
    And I place the order
    Then the order is rejected with "account suspended"

  Scenario: A new session starts with an empty cart
    Given I am signed in as "buyer-01"
    Then my cart holds 0 items
