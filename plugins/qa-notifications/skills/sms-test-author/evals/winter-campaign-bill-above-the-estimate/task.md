# The autumn SMS campaign cost far more than the budget tool said; redo the winter estimate

## Problem Description

Marketing budgets every SMS campaign with `python -m app.budget <campaign.json>`.
For the autumn campaign it estimated a little under $1,900; the Twilio invoice
came in at well over double that. Nobody changed the price, and the recipient
counts matched what we sent.

Finance will not approve the winter campaign (`campaigns/winter.json`) until
the estimator is fixed and they have a number they can trust. The copy in that
file is final and comes straight from the content team's CMS. We send from our
own long code, not through a Messaging Service.

The estimator has tests, and they pass.

## Output Specification

- Fix `app/segments.py` (and `app/budget.py` if needed).
- Update `tests/test_segments.py` so the tests would have caught the problem
  and pin the corrected behaviour. `pytest` must pass. Python 3.12, standard
  library only.
- `docs/winter-estimate.md`: the corrected per-message segment counts and total
  for `campaigns/winter.json`, and what changed.

## Input Files

Extract the following files before beginning.

=============== FILE: app/__init__.py ===============
"""Campaign tooling."""

=============== FILE: app/segments.py ===============
"""SMS segment count, used by the campaign budget tool."""
import math
import re

# Emoji and pictographs force Unicode (UCS-2) encoding.
_UNICODE = re.compile("[\U0001F300-\U0001FAFF\u2600-\u27BF]")


def encoding(text):
    return "UCS-2" if _UNICODE.search(text) else "GSM-7"


def count_segments(text):
    per_segment = 70 if encoding(text) == "UCS-2" else 160
    return max(1, math.ceil(len(text) / per_segment))

=============== FILE: app/budget.py ===============
"""Usage: python -m app.budget campaigns/<name>.json"""
import json
import sys

from app.segments import count_segments

PRICE_PER_SEGMENT_USD = 0.0083  # contracted US rate


def estimate(campaign):
    total = 0.0
    for msg in campaign["messages"]:
        total += count_segments(msg["body"]) * msg["recipients"] * PRICE_PER_SEGMENT_USD
    return round(total, 2)


if __name__ == "__main__":
    with open(sys.argv[1], encoding="utf-8") as fh:
        print(f"${estimate(json.load(fh)):,.2f}")

=============== FILE: tests/__init__.py ===============
"""Tests."""

=============== FILE: tests/test_segments.py ===============
from app.segments import count_segments, encoding


def test_short_ascii_is_one_segment():
    assert count_segments("x" * 160) == 1


def test_long_ascii_splits():
    assert count_segments("x" * 320) == 2


def test_emoji_forces_unicode():
    assert encoding("Order shipped \U0001F389") == "UCS-2"


def test_plain_text_is_gsm():
    assert encoding("Your code is 123456") == "GSM-7"

=============== FILE: campaigns/winter.json ===============
{
  "name": "winter-2026",
  "messages": [
    {
      "id": "launch",
      "body": "Winter sale starts Friday! We’ve cut prices on 2,000+ items — boots, coats, gloves and more. Shop now at brightpath.example/winter. Reply STOP to opt out.",
      "recipients": 182000
    },
    {
      "id": "points-expiry",
      "body": "Your BrightPath points are about to expire. Use them before 31 Dec at brightpath.example/points. Reply STOP to opt out.",
      "recipients": 64000
    },
    {
      "id": "member-thanks",
      "body": "Thanks for shopping with BrightPath this year. As a member you get free delivery on every order until 31 January, early access to the January sale from 2 January, and double points on gift cards bought before Christmas. See all of this season's member offers at brightpath.example/members. Reply STOP to opt out.",
      "recipients": 118000
    }
  ]
}
