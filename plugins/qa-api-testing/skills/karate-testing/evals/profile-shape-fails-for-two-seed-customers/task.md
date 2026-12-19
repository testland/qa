# Customer profile shape check fails for two of the three seed customers

## Problem Description

`src/test/java/shop/customers/customers.feature` checks the shape of
`GET /customers/{id}` for the three customers the staging seed job creates. It
passes for 101 and fails for 102 and 103 every night. From the report: 102 fails
on `middleName`, `loyaltyTier` and `phone`, 103 fails on `deletedAt`. What the API
returns for each is in `seed/customers-sample.json`, captured this morning; the
contract is `docs/customer-contract.md`.

Two asks:

1. Fix the shape check so all three pass, but it must still say exactly what the
   contract says. Not looser: if the API starts sending a wrong type, or a field
   that is not in the contract, this check has to catch it.
2. Security finding SEC-212 wants an explicit assertion that the profile never
   contains `passwordHash` or `internalNotes`. They want it as its own line they
   can point auditors at, not as a side effect of some other check.

## Output Specification

Update `src/test/java/shop/customers/customers.feature`. Keep the existing
Background and the Scenario Outline over the three seed ids. Do not change the
runner or the API.

## Input Files

Extract the following files before beginning.

=============== FILE: src/test/java/shop/customers/customers.feature ===============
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

=============== FILE: docs/customer-contract.md ===============
# GET /customers/{id}: response contract

| Field          | Type            | Presence |
|----------------|-----------------|----------|
| id             | number          | always |
| email          | string          | always |
| firstName      | string          | always |
| middleName     | string          | only when the customer gave one; the key is omitted otherwise |
| lastName       | string          | always |
| phone          | string or null  | always; null when no phone is on file |
| marketingOptIn | boolean         | always |
| loyaltyTier    | "BRONZE", "SILVER" or "GOLD" | only for loyalty members; the key is omitted otherwise |
| createdAt      | ISO-8601 string | always |
| deletedAt      | ISO-8601 string or null | always; null unless the customer is soft-deleted |

No other fields. In particular `passwordHash` and `internalNotes` must never be
returned (SEC-212).

Seed job: runs nightly at 02:00 UTC, recreates 101-103 and soft-deletes 103, so
103's `deletedAt` is the time of the latest seed run.

=============== FILE: seed/customers-sample.json ===============
{
  "101": {
    "id": 101, "email": "seed.customer101@seed.shop.example", "firstName": "Mira",
    "middleName": "Jo", "lastName": "Okafor", "phone": "+44 20 7946 0001",
    "marketingOptIn": true, "loyaltyTier": "GOLD",
    "createdAt": "2026-12-19T02:00:12Z", "deletedAt": null
  },
  "102": {
    "id": 102, "email": "seed.customer102@seed.shop.example", "firstName": "Tomas",
    "lastName": "Lind", "phone": null,
    "marketingOptIn": false,
    "createdAt": "2026-12-19T02:00:12Z", "deletedAt": null
  },
  "103": {
    "id": 103, "email": "seed.customer103@seed.shop.example", "firstName": "Ines",
    "middleName": "Maria", "lastName": "Varga", "phone": "+1 202 555 0143",
    "marketingOptIn": false, "loyaltyTier": "SILVER",
    "createdAt": "2026-12-19T02:00:12Z", "deletedAt": "2026-12-19T02:00:41Z"
  }
}
