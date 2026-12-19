@ui
Feature: Checkout in the browser

  Scenario: A guest sees the basket total
    Given the shop home page is open
    When the visitor adds "SKU-001" to the basket
    Then the basket shows a total of "24.99"

  Scenario: A signed-in customer reaches the payment step
    Given the customer "web-buyer" is signed in on the site
    When the customer goes to checkout
    Then the payment step is shown
