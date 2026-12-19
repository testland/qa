Feature: Orders API

  Scenario: Placing an order returns its number
    Given a customer account "api-buyer"
    When the customer places an order for "SKU-001"
    Then the response status is 201
    And the response contains an order number

  Scenario: Unknown products are rejected
    Given a customer account "api-buyer"
    When the customer places an order for "SKU-999"
    Then the response status is 422
