Feature: Account

  @ui
  Scenario: The profile page shows the email address
    Given the customer "web-buyer" is signed in on the site
    When the customer opens the profile page
    Then the page shows "web-buyer@example.test"

  Scenario: A password reset issues a token
    Given a customer account "api-buyer"
    When a password reset is requested for "api-buyer"
    Then the response status is 202
