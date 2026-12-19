Feature: Returns

  Background:
    Given a signed-in customer

  Scenario: A dispatched order cannot be cancelled from the returns page
    Given the customer has a dispatched order
    When the customer cancels the order
    Then the cancellation is refused

  Scenario: Delivery opens the return window
    Given the customer has a dispatched order
    When the order is marked as delivered
    Then the return deadline is shown

  Scenario: Returns are refused after the deadline
    Given the customer has a delivered order
    And the return deadline has passed
    When the customer starts a return
    Then the return is refused

  Scenario: Delivered orders keep their review link during a return
    Given the customer has a dispatched order
    And the order is marked as delivered
    When the customer starts a return
    Then a review link is shown
