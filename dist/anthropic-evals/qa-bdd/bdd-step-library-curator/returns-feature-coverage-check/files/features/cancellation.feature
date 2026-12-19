Feature: Order cancellation

  Background:
    Given a signed-in customer

  Scenario: An unshipped order can be cancelled
    Given the customer has an unshipped order
    When the customer cancels the order
    Then the order status is "Cancelled"
    And a refund is issued to the original card

  Scenario: A dispatched order cannot be cancelled
    Given the customer has a dispatched order
    When the customer cancels the order
    Then the cancellation is refused
