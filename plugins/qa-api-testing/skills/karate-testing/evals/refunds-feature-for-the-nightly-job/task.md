# Add refund coverage to the API feature suite

## Problem Description

Refunds went live on staging this week (`docs/refunds-api.md`) and the API suite
has nothing for them. The orders feature in
`src/test/java/shop/orders/orders.feature` is the only feature we have so far; it
was written in a hurry for the launch demo and has been passing since.

I need three cases covered: a partial refund is accepted; a refund larger than
what is left is rejected, including the case where a first partial refund already
used part of the balance; and a refund on a cancelled order is rejected. The new
feature joins the nightly GitHub Actions job next week, alongside orders.

## Output Specification

1. `src/test/java/shop/refunds/refunds.feature` with the three cases.
2. `src/test/java/shop/refunds/RefundsTest.java`, a runner like the orders one.
3. `RUNNING.md`: the exact Maven command the nightly job should run for the
   refunds feature, and anything the job has to provide for it.

You do not have to change the orders feature.

## Input Files

Extract the following files before beginning.

=============== FILE: pom.xml ===============
<project xmlns="http://maven.apache.org/POM/4.0.0">
  <modelVersion>4.0.0</modelVersion>
  <groupId>shop</groupId>
  <artifactId>shop-api-tests</artifactId>
  <version>1.0.0</version>
  <properties>
    <maven.compiler.release>21</maven.compiler.release>
    <karate.version>1.5.1</karate.version>
  </properties>
  <dependencies>
    <dependency>
      <groupId>io.karatelabs</groupId>
      <artifactId>karate-junit5</artifactId>
      <version>${karate.version}</version>
      <scope>test</scope>
    </dependency>
  </dependencies>
  <build>
    <testResources>
      <testResource>
        <directory>src/test/java</directory>
        <excludes><exclude>**/*.java</exclude></excludes>
      </testResource>
    </testResources>
  </build>
</project>

=============== FILE: src/test/java/shop/orders/OrdersTest.java ===============
package shop.orders;

import com.intuit.karate.junit5.Karate;

class OrdersTest {

    @Karate.Test
    Karate orders() {
        return Karate.run("orders").relativeTo(getClass());
    }
}

=============== FILE: src/test/java/shop/orders/orders.feature ===============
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

=============== FILE: docs/refunds-api.md ===============
# Refunds

`POST /orders/{orderId}/refunds` with body `{ "amount": number, "reason": string }`.
Amounts are in the order currency, two decimals.

| Case | Status | Body |
|------|--------|------|
| Accepted | 201 | `{ "refundId": "rf_<12 hex>", "orderId": number, "amount": number, "status": "PENDING", "createdAt": "<ISO-8601>" }` |
| Amount above what is left (order total minus earlier refunds) | 422 | `{ "code": "REFUND_EXCEEDS_BALANCE", "remaining": number }` |
| Order is CANCELLED | 409 | `{ "code": "ORDER_NOT_REFUNDABLE" }` |

Example (staging, 2026-12-16):

    POST /orders/88231/refunds  { "amount": 10.00, "reason": "damaged" }
    201 { "refundId": "rf_3f9a0c41b7e2", "orderId": 88231, "amount": 10.00,
          "status": "PENDING", "createdAt": "2026-12-16T10:41:07Z" }
