Feature: Refunds

  Background:
    Given a captured payment of 80.00 for order "ORD-5001"

  Scenario: A partial refund is accepted
    When 30.00 is refunded
    Then the refund is accepted
    And the payment shows 30.00 refunded

  Scenario: Refunding more than was captured is refused
    When 95.00 is refunded
    Then the refund is refused with "amount exceeds captured total"

  Scenario: Two partial refunds cannot exceed the capture
    Given 50.00 has already been refunded
    When 40.00 is refunded
    Then the refund is refused with "amount exceeds captured total"
