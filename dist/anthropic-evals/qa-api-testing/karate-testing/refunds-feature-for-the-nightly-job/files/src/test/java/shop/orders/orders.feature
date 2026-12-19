Feature: Orders

  Scenario: create an order
    Given url 'https://api.staging.shop.example'
    And path 'orders'
    And header Authorization = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJxYS1ib3QiLCJlbnYiOiJzdGFnaW5nIn0.q8T3x0b6dJv2Lw'
    And request { sku: 'SKU-RED-M', qty: 2 }
    When method post
    Then status 201
    And match response == { orderId: '#number', sku: 'SKU-RED-M', qty: 2, status: 'PLACED', total: 39.98 }

  Scenario: reject an unknown sku
    Given url 'https://api.staging.shop.example'
    And path 'orders'
    And header Authorization = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJxYS1ib3QiLCJlbnYiOiJzdGFnaW5nIn0.q8T3x0b6dJv2Lw'
    And request { sku: 'NOPE', qty: 1 }
    When method post
    Then status 422
    And match response.code == 'UNKNOWN_SKU'

  Scenario: cancel an order
    Given url 'https://api.staging.shop.example'
    And path 'orders'
    And header Authorization = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJxYS1ib3QiLCJlbnYiOiJzdGFnaW5nIn0.q8T3x0b6dJv2Lw'
    And request { sku: 'SKU-RED-M', qty: 1 }
    When method post
    Then status 201
    * def orderId = response.orderId
    Given url 'https://api.staging.shop.example'
    And path 'orders', orderId, 'cancel'
    And header Authorization = 'Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJxYS1ib3QiLCJlbnYiOiJzdGFnaW5nIn0.q8T3x0b6dJv2Lw'
    When method post
    Then status 200
    And match response.status == 'CANCELLED'
