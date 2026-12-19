# Gateway connection check never sees the broker's client count

## Problem Description

Ops want a CI check that the broker really holds a connection for each
ingest gateway after start-up, read from the broker's own statistics rather
than from our gateway code. A colleague drafted `tests/test_gateway_connections.py`
against the Mosquitto broker we run in CI. It fails every time:
`counts` is always empty. He tried raising the sleep to 2 s and it made no
difference.

The broker config in `tests/mosquitto.conf` is ours; it is only used by tests.

## Output Specification

- Make `tests/test_gateway_connections.py` a reliable check that all three
  simulated gateways are connected, as reported by the broker. Change
  `tests/conftest.py` and `tests/mosquitto.conf` as needed.
- Keep the CI job's duration reasonable; the whole broker suite currently
  takes about 40 s.
- Explain in your answer why the draft saw nothing.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
paho-mqtt==2.1.0
pytest==8.3.3

=============== FILE: tests/mosquitto.conf ===============
listener 1883
allow_anonymous true
persistence false
log_dest stdout

=============== FILE: .github/workflows/broker-tests.yml ===============
name: broker-tests
on: [pull_request]
jobs:
  broker:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v5
      - run: docker run -d --name mosquitto -p 1883:1883 -v "$PWD/tests/mosquitto.conf:/mosquitto/config/mosquitto.conf" eclipse-mosquitto:2.0.20
      - uses: actions/setup-python@v5
        with: { python-version: '3.12' }
      - run: pip install -r requirements-dev.txt
      - run: pytest tests -q

=============== FILE: tests/conftest.py ===============
import paho.mqtt.client as mqtt
import pytest

BROKER = ("localhost", 1883)


def new_client(client_id):
    c = mqtt.Client(mqtt.CallbackAPIVersion.VERSION2, client_id=client_id, protocol=mqtt.MQTTv5)
    c.connect(*BROKER)
    c.loop_start()
    return c


@pytest.fixture
def gateways():
    """Three simulated ingest gateways. The gateway name only goes in the payload."""
    sims = []
    for name in ("gw-north", "gw-south", "gw-east"):
        c = new_client("gateway-sim")
        c.publish(f"ingest/hello", name, qos=1).wait_for_publish(timeout=5)
        sims.append(c)
    yield sims
    for c in sims:
        c.disconnect()
        c.loop_stop()

=============== FILE: tests/test_gateway_connections.py ===============
import time

from conftest import new_client


def test_broker_sees_all_gateways(gateways):
    seen = []
    mon = new_client("qa-monitor")
    mon.on_message = lambda c, u, m: seen.append((m.topic, m.payload))
    mon.subscribe("#", qos=0)
    time.sleep(2)
    mon.disconnect()
    mon.loop_stop()

    counts = [int(p) for t, p in seen if t == "$SYS/broker/clients/connected"]
    assert counts and counts[-1] == 4  # three gateways + this monitor
