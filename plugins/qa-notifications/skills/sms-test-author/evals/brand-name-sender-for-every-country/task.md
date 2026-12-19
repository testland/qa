# Brand team wants every text to come from "BRIGHTPATH" instead of a phone number

## Problem Description

Ticket BRAND-88 from the brand team:

> Customers in the UK and Germany tell support they ignore our delivery texts
> because they come from an American phone number and look like spam. Please
> make all our SMS show "BRIGHTPATH" as the sender, everywhere, so it matches
> the app and the emails. We have already registered BRIGHTPATH as a sender ID
> with Twilio for the UK and Germany.

We send to customers in the US, Canada, the UK and Germany. There are three
kinds of text today, all in `app/notifications.py`: a dispatch notice, a
delivery-slot confirmation that asks the customer to reply YES or NO, and a
weekly offers text. Today everything goes out from our registered US long code.

Please make the change and add tests so the sender behaviour is pinned, and
write a short note for the brand team in `docs/brand-88.md` about what changed.

## Output Specification

- Change `app/` to make the sender change.
- Tests under `tests/` (pytest, no network; use the fake client in
  `tests/conftest.py`) that pin which sender each kind of text uses for each
  of the four countries. Keep the existing tests passing.
- `docs/brand-88.md` for the brand team.

## Input Files

Extract the following files before beginning.

=============== FILE: app/__init__.py ===============
"""Delivery notifications."""

=============== FILE: app/notifications.py ===============
US_LONG_CODE = "+14155550123"  # 10DLC, registered campaign "Delivery updates"


def _send(client, to, body):
    return client.messages.create(from_=US_LONG_CODE, to=to, body=body)


def dispatch_notice(client, to, order_no):
    return _send(client, to, f"Your order {order_no} has left our warehouse.")


def slot_confirmation(client, to, slot):
    return _send(
        client,
        to,
        f"Your delivery is booked for {slot}. Reply YES to confirm or NO to change it.",
    )


def weekly_offers(client, to, offer):
    return _send(client, to, f"This week: {offer}. Reply STOP to opt out.")

=============== FILE: tests/conftest.py ===============
import pytest


class FakeMessages:
    def __init__(self):
        self.sent = []

    def create(self, **kwargs):
        self.sent.append(kwargs)
        return type("Message", (), {"sid": f"SM{len(self.sent):032d}"})()


class FakeClient:
    def __init__(self):
        self.messages = FakeMessages()


@pytest.fixture
def client():
    return FakeClient()

=============== FILE: tests/test_notifications.py ===============
from app.notifications import dispatch_notice, slot_confirmation


def test_dispatch_notice_mentions_order(client):
    dispatch_notice(client, "+447700900123", "A-1001")
    assert "A-1001" in client.messages.sent[0]["body"]


def test_slot_confirmation_asks_for_reply(client):
    slot_confirmation(client, "+15125550147", "Tue 10:00-12:00")
    assert "Reply YES" in client.messages.sent[0]["body"]
