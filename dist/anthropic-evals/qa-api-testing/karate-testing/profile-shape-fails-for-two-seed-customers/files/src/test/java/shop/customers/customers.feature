Feature: Customer profile

  Background:
    * url karate.properties['api.url']
    * header Authorization = 'Bearer ' + karate.properties['api.token']

  Scenario Outline: profile shape for seed customer <id>
    Given path 'customers', <id>
    When method get
    Then status 200
    And match response ==
      """
      {
        id: '#number',
        email: '#string',
        firstName: '#string',
        middleName: '#string',
        lastName: '#string',
        phone: '#string',
        marketingOptIn: '#boolean',
        loyaltyTier: '#string',
        createdAt: '#string',
        deletedAt: '#null'
      }
      """

    Examples:
      | id  |
      | 101 |
      | 102 |
      | 103 |
