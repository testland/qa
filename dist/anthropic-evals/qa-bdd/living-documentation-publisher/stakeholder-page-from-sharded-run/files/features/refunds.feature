@refunds
Feature: Refunds

  Scenario: A partial refund goes back to the card
    Given a captured payment of £80.00
    When £30.00 is refunded
    Then the card is credited £30.00

  @wip
  Scenario: Refunds above £500 need approval
    Given a captured payment of £900.00
    When £600.00 is refunded
    Then the refund waits for approval
