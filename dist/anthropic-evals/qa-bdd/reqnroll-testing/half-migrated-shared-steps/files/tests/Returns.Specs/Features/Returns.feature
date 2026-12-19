Feature: Returns

  Scenario: A delivered order can be returned
    Given the customer "C-1001" is signed in
    When they return order "ORD-2001"
    Then the return is accepted
