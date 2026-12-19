Feature: Delivery tracking

  Background:
    Given a signed-in customer

  Scenario: Delivered orders show the delivery date
    Given the customer has a dispatched order
    And the order is marked as delivered
    When the customer opens the order
    Then the delivery date is shown

  Scenario: Delivered orders can be reviewed
    Given the customer has a dispatched order
    And the order is marked as delivered
    When the customer opens the order
    Then a review link is shown
