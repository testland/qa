Feature: Returns

  Scenario: A paid order can be returned
    Given the user is logged in
    And the user places an order for "SKU-001"
    When the user starts a return
    Then the order status is "Return requested"
