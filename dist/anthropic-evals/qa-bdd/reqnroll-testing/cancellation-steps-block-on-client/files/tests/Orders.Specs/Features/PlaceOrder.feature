Feature: Place order

  Scenario: A new order waits for dispatch
    Given customer "C-1001" has placed an order for "SKU-001"
    Then the order status is "AwaitingDispatch"
