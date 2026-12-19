Feature: Checkout

  Background:
    Given a signed-in member "M-100"

  Scenario: Delivery is charged on small orders
    Given the basket subtotal is £20.00
    And the delivery charge is £3.95
    When the member checks out
    Then the order total is £23.95
