Feature: Order cancellation

  Scenario: An order awaiting dispatch can be cancelled
    Given customer "C-1001" has placed an order for "SKU-001"
    When the customer cancels the order because "ordered by mistake"
    Then the cancellation is accepted
    And the order status is "Cancelled"

  Scenario: A dispatched order cannot be cancelled
    Given customer "C-1001" has placed an order for "SKU-001"
    And the order has been dispatched
    When the customer cancels the order because "changed my mind"
    Then the cancellation is refused with "already dispatched"

  Scenario: Cancelling refunds the order total as store credit
    Given customer "C-1002" has placed an order for "SKU-001"
    When the customer cancels the order because "too slow"
    Then the customer's store credit equals the order total
