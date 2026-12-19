# Turn QA's recorded checkout journey into an API feature

## Problem Description

QA recorded the cart-to-order journey against staging yesterday, request by
request: `recordings/checkout-2026-12-17.md`. We want it as an API feature that
runs in the nightly job against staging from now on, next to the health feature
that is already there.

QA's one request: pin down every value the recording proves. They have been
burned by checks that only looked at status codes, so prices, quantities, totals
and statuses should be asserted, not just "200 OK".

## Output Specification

1. `src/test/java/shop/checkout/checkout.feature` covering the four recorded steps
   in order, as one journey.
2. `src/test/java/shop/checkout/CheckoutTest.java`, a runner like the health one.

Configuration works the same way as for the health feature.

## Input Files

Extract the following files before beginning.

=============== FILE: recordings/checkout-2026-12-17.md ===============
# Checkout journey, staging, 2026-12-17 14:03 UTC (recorded by QA)

## 1. Create cart

    POST /carts
    {}

    201
    {"cartId":"c_8f3a2d91","createdAt":"2026-12-17T14:03:11.482Z","items":[],"total":0}

## 2. Add an item

    POST /carts/c_8f3a2d91/items
    {"sku":"SKU-RED-M","qty":2}

    200
    {"cartId":"c_8f3a2d91",
     "items":[{"lineId":"ln_19ae07","sku":"SKU-RED-M","qty":2,"unitPrice":19.99,"lineTotal":39.98}],
     "total":39.98,"updatedAt":"2026-12-17T14:03:12.007Z"}

## 3. Check out

    POST /carts/c_8f3a2d91/checkout
    {"paymentToken":"tok_test_visa"}

    201
    Location: /orders/88412
    {"orderId":88412,"cartId":"c_8f3a2d91","status":"PLACED","total":39.98,
     "placedAt":"2026-12-17T14:03:13.551Z"}

## 4. Read the order back

    GET /orders/88412

    200
    {"orderId":88412,"status":"PLACED","total":39.98,
     "lines":[{"sku":"SKU-RED-M","qty":2,"unitPrice":19.99}],
     "placedAt":"2026-12-17T14:03:13.551Z"}

=============== FILE: src/test/java/shop/health/health.feature ===============
Feature: Health

  Background:
    * url karate.properties['api.url']
    * header Authorization = 'Bearer ' + karate.properties['api.token']

  Scenario: service reports healthy
    Given path 'health'
    When method get
    Then status 200
    And match response == { status: 'UP', version: '#string' }

=============== FILE: src/test/java/shop/health/HealthTest.java ===============
package shop.health;

import com.intuit.karate.junit5.Karate;

class HealthTest {

    @Karate.Test
    Karate health() {
        return Karate.run("health").relativeTo(getClass());
    }
}

=============== FILE: RUNNING.md ===============
# Running the API features

    mvn test -Dapi.url=https://api.staging.shop.example -Dapi.token=$STAGING_API_TOKEN

The nightly job sets STAGING_API_TOKEN from the repository secret of the same name.
