Feature: Orders

  Scenario: A paid order is confirmed
    Given a user is logged in
    When the user places an order for "SKU-001"
    Then the order status is "Paid"

  Scenario: An order for an unknown product is rejected
    Given a user is logged in
    When the user places an order for "SKU-404"
    Then the order status is "Rejected"

  Scenario: An admin can refund an order
    Given an authenticated user
    And the user places an order for "SKU-001"
    And an admin is logged in
    When the admin refunds the order
    Then the order status is "Refunded"
