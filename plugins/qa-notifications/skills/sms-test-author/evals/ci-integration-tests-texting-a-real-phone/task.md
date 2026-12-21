# CI's SMS integration test texts the QA lead's phone on every pipeline run

## Problem Description

`tests/integration/test_sms_live.py` sends a real login code through Twilio on
every CI run, to the phone number in the `QA_PHONE` secret. That phone gets
around 40 texts a day, finance has asked why a test pipeline appears on the
Twilio bill, and the test only ever covers the happy path anyway.

What I want instead: integration tests that still go through Twilio's real API
from CI (we have been bitten by SDK upgrades before, so mocking the client
entirely is not what I am after), that never deliver a text to anyone and cost
nothing, and that also cover the error handling in `send_code`: a malformed
number, a number Twilio cannot route to, a recipient who has opted out, and a
country we have not enabled. Those exceptions drive what the login page shows,
and none of them is tested today.

Production must keep sending exactly as it does now.

## Output Specification

- Replace `tests/integration/test_sms_live.py` with tests that meet the above.
  Python 3.12, `twilio` 9.x, `pytest`.
- Change `app/sms.py` only as far as the tests need; production behaviour must
  not change.
- Update `.github/workflows/ci.yml` for any secrets or environment the tests
  need. Assume new repository secrets can be created.

## Input Files

Extract the following files before beginning.

=============== FILE: app/__init__.py ===============
"""Login service."""

=============== FILE: app/sms.py ===============
import os

from twilio.base.exceptions import TwilioRestException
from twilio.rest import Client


class SmsError(Exception):
    pass


class UnreachableNumber(SmsError):
    """Shown as 'We can't text that number' on the login page."""


class OptedOut(SmsError):
    """Shown as 'You've turned off texts from us; reply START to turn them on'."""


class RegionNotEnabled(SmsError):
    """Shown as 'Text login isn't available in your country yet'."""


def make_client():
    return Client(os.environ["TWILIO_ACCOUNT_SID"], os.environ["TWILIO_AUTH_TOKEN"])


def send_code(client, to, code):
    try:
        message = client.messages.create(
            messaging_service_sid=os.environ["TWILIO_MESSAGING_SERVICE_SID"],
            to=to,
            body=f"Your Acme login code is {code}",
        )
    except TwilioRestException as exc:
        if exc.code in (21211, 21612):
            raise UnreachableNumber(to) from exc
        if exc.code == 21610:
            raise OptedOut(to) from exc
        if exc.code == 21408:
            raise RegionNotEnabled(to) from exc
        raise
    return message.sid

=============== FILE: tests/integration/test_sms_live.py ===============
import os

from app.sms import make_client, send_code


def test_login_code_is_sent():
    sid = send_code(make_client(), os.environ["QA_PHONE"], "482913")
    assert sid.startswith("SM")

=============== FILE: tests/unit/test_login_copy.py ===============
from app.sms import OptedOut, RegionNotEnabled, UnreachableNumber


def test_errors_are_distinct_types():
    assert not issubclass(OptedOut, UnreachableNumber)
    assert not issubclass(RegionNotEnabled, UnreachableNumber)

=============== FILE: .github/workflows/ci.yml ===============
name: ci
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: pip install "twilio>=9,<10" pytest
      - run: pytest -q
        env:
          TWILIO_ACCOUNT_SID: ${{ secrets.TWILIO_ACCOUNT_SID }}
          TWILIO_AUTH_TOKEN: ${{ secrets.TWILIO_AUTH_TOKEN }}
          TWILIO_MESSAGING_SERVICE_SID: ${{ secrets.TWILIO_MESSAGING_SERVICE_SID }}
          QA_PHONE: ${{ secrets.QA_PHONE }}
