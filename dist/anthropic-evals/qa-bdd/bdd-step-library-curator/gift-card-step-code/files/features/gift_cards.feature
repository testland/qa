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
