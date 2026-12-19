Feature: Health

  Background:
    * url karate.properties['api.url']
    * header Authorization = 'Bearer ' + karate.properties['api.token']

  Scenario: service reports healthy
    Given path 'health'
    When method get
    Then status 200
    And match response == { status: 'UP', version: '#string' }
