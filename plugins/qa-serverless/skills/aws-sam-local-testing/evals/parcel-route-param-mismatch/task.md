# GET /parcels/{id} answers "Internal server error" in staging while every test is green

## Problem Description

Since Tuesday's deploy, every call to the parcel lookup endpoint in staging
comes back as `{"message": "Internal server error"}`. CloudWatch for
`ParcelLookupFunction` shows a `KeyError: 'trackingNumber'` on each request.

The only change in that deploy was PR #212, which renamed the path segment in
`template.yaml` from `{trackingNumber}` to `{id}` to follow the API style guide.
Nobody touched the handler. CI was green: the unit tests in `tests/unit` build
their own events and call the handler directly, and they still pass.

## Output Specification

- Fix the bug. The public route stays `/parcels/{id}` (the style guide wins).
- Add a test, or a test layer, that would have failed on PR #212, so the next
  rename of a path segment, query parameter or route cannot ship green. Put new
  tests under `tests/integration/` and wire them into the `Makefile`.
- Keep `tests/unit/` (update its event keys if the fix requires it).
- Explain in `tests/integration/README.md` how the new tests run locally and
  in CI.

## Input Files

Extract the following files before beginning.

=============== FILE: template.yaml ===============
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Description: parcel-tracking

Globals:
  Function:
    Runtime: python3.12
    Timeout: 5
    MemorySize: 256

Resources:
  ParcelLookupFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: src/parcels/
      Handler: app.handler
      Events:
        Lookup:
          Type: Api
          Properties:
            Path: /parcels/{id}
            Method: GET

=============== FILE: src/parcels/app.py ===============
import json

HUBS = {"1": "LEJ", "2": "CDG", "3": "MAD", "4": "WAW"}


def _check_digit_ok(number):
    digits = [int(c) for c in number[:-1]]
    weighted = sum(d * (3 if i % 2 == 0 else 1) for i, d in enumerate(digits))
    return (10 - weighted % 10) % 10 == int(number[-1])


def _response(status, body):
    return {
        "statusCode": status,
        "headers": {"Content-Type": "application/json"},
        "body": json.dumps(body),
    }


def handler(event, context):
    number = event["pathParameters"]["trackingNumber"]
    if not (number.isdigit() and len(number) == 12):
        return _response(400, {"error": "malformed tracking number"})
    if not _check_digit_ok(number):
        return _response(404, {"error": "unknown parcel"})
    return _response(200, {"trackingNumber": number, "hub": HUBS.get(number[0], "HAM")})

=============== FILE: tests/unit/test_app.py ===============
import json

from app import handler


def lookup(number):
    event = {"httpMethod": "GET", "pathParameters": {"trackingNumber": number}}
    return handler(event, None)


def test_valid_number_routes_to_hub():
    result = lookup("200000000004")
    assert result["statusCode"] == 200
    assert json.loads(result["body"])["hub"] == "CDG"


def test_bad_check_digit_is_unknown():
    assert lookup("200000000005")["statusCode"] == 404


def test_malformed_number_is_rejected():
    assert lookup("ABC")["statusCode"] == 400

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = src/parcels

=============== FILE: Makefile ===============
.PHONY: build test-unit

build:
	sam build

test-unit:
	pytest tests/unit

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with: { python-version: '3.12' }
      - uses: aws-actions/setup-sam@v2
      - run: pip install pytest requests
      - run: make build
      - run: make test-unit
