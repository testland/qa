Feature: Profile

  Background:
    Given the profile service is reachable
    And I am logged in

  Scenario: The profile shows the email address
    Then the profile shows the email address
