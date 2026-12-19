Feature: Bulk orders

  Scenario: Ten mugs get the bulk discount
    Given an empty cart
    And the cart contains 10 of MUG-220
    Then the number of cart lines is 1
    And the cart total is 68.00

  Scenario: Nine mugs do not
    Given an empty cart
    And the cart contains 9 of MUG-220
    Then the cart total is 72.00

  Scenario: The discount applies per line
    Given an empty cart
    And the cart contains 12 of MUG-220
    And the cart contains PEN-014
    Then the number of cart lines is 2
    And the cart total is 83.10
