@payments
Feature: Card payments

  Scenario: A valid card is charged
    Given a basket worth £42.00
    When the customer pays with a valid card
    Then the card is charged £42.00

  Scenario: A declined card creates no order
    Given a basket worth £42.00
    When the customer pays with a declined card
    Then no order is created
