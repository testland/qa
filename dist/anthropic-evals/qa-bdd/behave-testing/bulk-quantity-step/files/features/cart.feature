Feature: Cart

  Scenario: One book
    Given an empty cart
    And the cart contains BOOK-001
    Then the number of cart lines is 1
    And the cart total is 24.99

  Scenario: A book and a pen
    Given an empty cart
    And the cart contains BOOK-001
    And the cart contains PEN-014
    Then the number of cart lines is 2
    And the cart total is 26.49
