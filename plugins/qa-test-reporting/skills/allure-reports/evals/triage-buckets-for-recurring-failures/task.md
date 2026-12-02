# Split three recurring nightly failure causes into their own report buckets

## Problem Description

The nightly pytest run publishes an Allure report, and the triage rota works
from its Categories tab. `allure/categories.json` has two entries today,
"Infrastructure problems" and "Product defects". The rota's dashboard filters
on those exact names, so they have to stay as they are and keep catching
everything that is not one of the new buckets below.

Most of last month's triage time went into three causes that keep coming back,
and they are buried in the existing two buckets. We want each one counted on
its own:

- **Payment sandbox timeouts** - read timeouts talking to `sandbox.payfast.test`.
- **Shared Postgres refused** - connection refused from the shared database
  host `pg-shared.internal`.
- **Flag service 503** - the feature-flag service answering 503.

Anything else, including other connection problems and assertion failures that
merely mention one of those systems, should keep landing where it does today.

`samples/last-night.json` holds eight results from last night exactly as the
report shows them (status and message), so you can check the patterns against
real text. CI copies `allure/categories.json` into the results directory right
before `allure generate`; that part works and needs no change.

## Output Specification

1. Update `allure/categories.json` with the three new buckets.
2. Write `CATEGORIES.md` with one line per entry in `samples/last-night.json`
   giving the bucket that result will land in once your file is in place, and
   one sentence on how you made sure of it.

## Input Files

Extract the following files before beginning.

=============== FILE: allure/categories.json ===============
[
  {
    "name": "Infrastructure problems",
    "matchedStatuses": ["broken"]
  },
  {
    "name": "Product defects",
    "matchedStatuses": ["failed"]
  }
]

=============== FILE: samples/last-night.json ===============
[
  {
    "test": "tests/payments/test_capture.py::test_capture_full_amount",
    "status": "broken",
    "message": "requests.exceptions.ReadTimeout: HTTPSConnectionPool(host='sandbox.payfast.test', port=443): Read timed out. (read timeout=10)"
  },
  {
    "test": "tests/orders/test_history.py::test_history_paginates",
    "status": "broken",
    "message": "psycopg.OperationalError: connection failed: connection to server at \"pg-shared.internal\" (10.4.2.17), port 5432 failed: Connection refused\n\tIs the server running on that host and accepting TCP/IP connections?"
  },
  {
    "test": "tests/checkout/test_flags.py::test_new_checkout_enabled",
    "status": "broken",
    "message": "flags.client.FlagServiceError: GET /v2/flags/checkout-v2 returned 503 Service Unavailable"
  },
  {
    "test": "tests/tax/test_rounding.py::test_vat_rounds_half_up",
    "status": "failed",
    "message": "AssertionError: assert 1200 == 1210"
  },
  {
    "test": "tests/payments/test_cards.py::test_test_card_is_approved",
    "status": "failed",
    "message": "AssertionError: payment sandbox returned status 'declined' for card ending 4242, expected 'approved'"
  },
  {
    "test": "tests/payments/test_refund.py::test_partial_refund",
    "status": "broken",
    "message": "requests.exceptions.ReadTimeout: HTTPSConnectionPool(host='sandbox.payfast.test', port=443): Read timed out. (read timeout=10)"
  },
  {
    "test": "tests/checkout/test_flags.py::test_flag_cache_warm",
    "status": "broken",
    "message": "requests.exceptions.ConnectionError: HTTPConnectionPool(host='flags.internal', port=80): Max retries exceeded with url: /v2/flags (Caused by NewConnectionError('<urllib3.connection.HTTPConnection object at 0x7f3a>: Failed to establish a new connection: [Errno 111] Connection refused'))"
  },
  {
    "test": "tests/search/test_index.py::test_reindex_after_import",
    "status": "broken",
    "message": "KeyError: 'shipping_total'"
  }
]
