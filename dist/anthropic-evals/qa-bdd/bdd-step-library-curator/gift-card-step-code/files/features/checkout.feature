Feature: Checkout

  Background:
    Given a signed-in customer

  Scenario: Paying by card
    Given the basket contains 2 items worth £30.00
    When the customer pays by card
    Then the order is confirmed
    And the card is charged £30.00
