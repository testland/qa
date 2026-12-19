# Review the payments client retry policy and the REST error contract

## Problem Description

Checkout talks to `PaymentsService` over gRPC with the service config in
`config/payments_service_config.json`. The web checkout goes through our
gRPC-Gateway (grpc-gateway v2, default error handler) and the contract suite
in `tests/contract/` checks which HTTP status each gRPC error becomes.

Both files were written by different people at different times and nobody
has checked them against what the status codes actually mean. Before the
holiday freeze I want them reviewed and fixed. `docs/payments-errors.md`
lists what the payments server returns and when.

`tests/contract/test_error_contract.py` runs against the staging gateway in
CI; it skips itself here because `GATEWAY_URL` is not set. Its expectations
come from `tests/contract/error_contract.json`.

## Output Specification

- Fix `config/payments_service_config.json`.
- Fix `tests/contract/error_contract.json`. Do not change the test runner.
- Write `docs/payments-retry-review.md`: every change, and the reason for it.

## Input Files

Extract the following files before beginning.

=============== FILE: config/payments_service_config.json ===============
{
  "methodConfig": [
    {
      "name": [{"service": "acme.payments.v1.PaymentsService"}],
      "timeout": "3s",
      "retryPolicy": {
        "maxAttempts": 4,
        "initialBackoff": "0.2s",
        "maxBackoff": "2s",
        "backoffMultiplier": 2,
        "retryableStatusCodes": [
          "UNAVAILABLE",
          "DEADLINE_EXCEEDED",
          "RESOURCE_EXHAUSTED",
          "ABORTED",
          "INTERNAL"
        ]
      }
    }
  ]
}

=============== FILE: docs/payments-errors.md ===============
# PaymentsService error codes

| Situation | Code |
|---|---|
| Malformed amount or currency | INVALID_ARGUMENT |
| Capture of an authorization that was voided or already captured | FAILED_PRECONDITION |
| Concurrent update of the same payment (optimistic version check failed) | ABORTED |
| Merchant over its per-minute API quota | RESOURCE_EXHAUSTED |
| Card network did not answer within our 2 s budget | DEADLINE_EXCEEDED |
| Ledger write failed an internal consistency check | INTERNAL |
| Pod draining during a deploy, or the database failover window | UNAVAILABLE |
| Caller's request context was cancelled (browser closed, client gave up) | CANCELLED |
| Missing or expired service token | UNAUTHENTICATED |

Capture, refund and void are not idempotent today; idempotency keys are
planned for Q2.

=============== FILE: tests/contract/error_contract.json ===============
[
  {"case": "malformed amount", "grpc": "INVALID_ARGUMENT", "http": 400},
  {"case": "capture voided authorization", "grpc": "FAILED_PRECONDITION", "http": 412},
  {"case": "version conflict", "grpc": "ABORTED", "http": 409},
  {"case": "merchant over quota", "grpc": "RESOURCE_EXHAUSTED", "http": 429},
  {"case": "card network timeout", "grpc": "DEADLINE_EXCEEDED", "http": 504},
  {"case": "ledger consistency failure", "grpc": "INTERNAL", "http": 500},
  {"case": "pod draining", "grpc": "UNAVAILABLE", "http": 503},
  {"case": "client went away", "grpc": "CANCELLED", "http": 408},
  {"case": "expired token", "grpc": "UNAUTHENTICATED", "http": 401}
]

=============== FILE: tests/contract/test_error_contract.py ===============
import json
import os
import pathlib
import urllib.error
import urllib.request

import pytest

GATEWAY_URL = os.environ.get("GATEWAY_URL")
CONTRACT = json.loads((pathlib.Path(__file__).parent / "error_contract.json").read_text())

pytestmark = pytest.mark.skipif(not GATEWAY_URL, reason="GATEWAY_URL not set")


@pytest.mark.parametrize("row", CONTRACT, ids=[r["case"] for r in CONTRACT])
def test_gateway_maps_grpc_code_to_http_status(row):
    # The staging payments server has a test hook that answers this route
    # with the requested gRPC code.
    req = urllib.request.Request(
        f"{GATEWAY_URL}/v1/test-hooks/fail-with/{row['grpc']}", method="POST", data=b"{}"
    )
    try:
        status = urllib.request.urlopen(req, timeout=5).status
    except urllib.error.HTTPError as e:
        status = e.code
    assert status == row["http"]
