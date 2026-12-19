# Local Lambda integration test still returns the old shipping quote after the rounding fix

## Problem Description

I merged QUO-311 this morning: shipping quotes now round up to the next 0.05
instead of rounding to the cent (carrier contract change). The change is in
`src/quote/pricing.py` and the unit tests in `tests/unit` pass with the new
numbers.

The integration suite in `tests/integration` runs the function inside the
Lambda Python container, so it is the thing we trust before a deploy. On my
laptop `make test-integration` still gets `12.26` for the 7.1 kg domestic quote,
which is the old rounding. A teammate who cloned the repo yesterday gets `12.30`
and a green run. CI is green too. I've cleared `.pytest_cache`, restarted
Docker and re-pulled the runtime image; no change.

Separately, `test_quote_latency_under_budget` fails on roughly one run in three,
on laptops and in CI. The 1.5 s number is the carrier SLA for a quote. People
just press re-run.

## Output Specification

- Find out why my machine runs old code, and change the harness
  (`tests/integration/sam.py`, `tests/integration/conftest.py`, the `Makefile`,
  whatever needs it) so that nobody, on any machine, can get an integration
  run that exercises anything other than the code in the working tree.
- Deal with `test_quote_latency_under_budget` properly instead of leaving it to
  re-runs.
- Write `docs/testing.md`: how the integration suite runs, what you changed
  and why.
- Leave `tests/unit/` and `src/` behaviour unchanged.

## Input Files

Extract the following files before beginning.

=============== FILE: template.yaml ===============
AWSTemplateFormatVersion: '2010-09-09'
Transform: AWS::Serverless-2016-10-31
Description: shipping-quotes

Globals:
  Function:
    Runtime: python3.12
    Timeout: 10
    MemorySize: 256

Resources:
  QuoteFunction:
    Type: AWS::Serverless::Function
    Properties:
      CodeUri: src/quote/
      Handler: app.handler
      Environment:
        Variables:
          POWERTOOLS_SERVICE_NAME: quotes
      Events:
        Quote:
          Type: Api
          Properties:
            Path: /quote
            Method: POST

=============== FILE: src/quote/app.py ===============
import json

from aws_lambda_powertools import Logger

from pricing import quote_total

logger = Logger()


@logger.inject_lambda_context
def handler(event, context):
    body = json.loads(event.get("body") or "{}")
    total = quote_total(body["weight_kg"], body["zone"])
    logger.info("quoted", extra={"zone": body["zone"], "total": str(total)})
    return {"statusCode": 200, "body": json.dumps({"total": str(total)})}

=============== FILE: src/quote/pricing.py ===============
from decimal import ROUND_UP, Decimal

RATES = {"domestic": Decimal("4.10"), "eu": Decimal("7.35"), "world": Decimal("12.80")}
PER_KG = Decimal("1.15")
STEP = Decimal("0.05")


def quote_total(weight_kg, zone):
    raw = RATES[zone] + PER_KG * Decimal(str(weight_kg))
    # QUO-311: carrier contract says totals round UP to the next 0.05.
    return (raw / STEP).quantize(Decimal("1"), rounding=ROUND_UP) * STEP

=============== FILE: src/quote/requirements.txt ===============
aws-lambda-powertools==3.4.0

=============== FILE: tests/unit/test_pricing.py ===============
from decimal import Decimal

from pricing import quote_total


def test_rounds_up_to_next_five_cents():
    assert quote_total(7.1, "domestic") == Decimal("12.30")


def test_exact_multiple_is_unchanged():
    assert quote_total(7, "domestic") == Decimal("12.15")

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = src/quote tests/integration

=============== FILE: tests/integration/sam.py ===============
import json
import subprocess


def invoke(function, event):
    proc = subprocess.run(
        ["sam", "local", "invoke", function, "--event", "-"],
        input=json.dumps(event),
        text=True,
        capture_output=True,
        check=True,
    )
    return json.loads(proc.stdout.strip().splitlines()[-1])

=============== FILE: tests/integration/conftest.py ===============
import json
import pathlib

import pytest

EVENTS = pathlib.Path(__file__).resolve().parents[2] / "events"


@pytest.fixture
def quote_event():
    return json.loads((EVENTS / "quote.json").read_text())

=============== FILE: tests/integration/test_quote_invoke.py ===============
import json
import time

from sam import invoke


def test_domestic_quote_rounds_up(quote_event):
    quote_event["body"] = json.dumps({"weight_kg": 7.1, "zone": "domestic"})
    result = invoke("QuoteFunction", quote_event)
    assert result["statusCode"] == 200
    assert json.loads(result["body"])["total"] == "12.30"


def test_quote_latency_under_budget(quote_event):
    quote_event["body"] = json.dumps({"weight_kg": 2, "zone": "eu"})
    start = time.monotonic()
    invoke("QuoteFunction", quote_event)
    assert time.monotonic() - start < 1.5  # carrier SLA for a quote

=============== FILE: events/quote.json ===============
{"resource": "/quote", "path": "/quote", "httpMethod": "POST",
 "headers": {"Content-Type": "application/json"}, "queryStringParameters": null,
 "pathParameters": null, "isBase64Encoded": false, "body": "{}",
 "requestContext": {"resourcePath": "/quote", "httpMethod": "POST", "stage": "Prod"}}

=============== FILE: Makefile ===============
.PHONY: build test-unit test-integration

build:
	sam build

test-unit:
	pytest tests/unit

test-integration:
	pytest tests/integration

=============== FILE: CONTRIBUTING.md ===============
# Contributing

1. Install the SAM CLI and Docker.
2. After cloning, run `make build` once.
3. `make test-unit` for fast feedback, `make test-integration` before you push.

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
      - run: pip install pytest
      - run: make build
      - run: make test-unit
      - run: make test-integration
