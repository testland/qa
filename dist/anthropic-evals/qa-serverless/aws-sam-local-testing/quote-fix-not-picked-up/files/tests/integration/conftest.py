import json
import pathlib

import pytest

EVENTS = pathlib.Path(__file__).resolve().parents[2] / "events"


@pytest.fixture
def quote_event():
    return json.loads((EVENTS / "quote.json").read_text())
