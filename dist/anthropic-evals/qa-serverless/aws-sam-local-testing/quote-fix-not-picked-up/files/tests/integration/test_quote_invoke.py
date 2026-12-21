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
