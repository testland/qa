# Fleet presence suite fails about half the runs since random ordering was turned on

## Problem Description

We added `pytest-randomly` to catch order-dependent tests, and the broker-backed
presence suite in `tests/test_presence.py` now fails on roughly every second
run. Each test passes on its own. It is worse on developer laptops, where the
Mosquitto container from `docker-compose.yml` stays up for days; there the
"unknown device" test can fail even when it runs first.

Devices announce themselves through `src/fleet.py`. The dashboard subscribes to
`fleet/+/status` when an operator opens it and relies on getting the current
status of every known device straight away.

## Output Specification

- Make `tests/test_presence.py` (and `tests/conftest.py`) pass in any order,
  against a fresh broker or one that has been running for days.
- Keep random ordering on, keep the broker config's persistence, and do not
  change the topics `src/fleet.py` uses.
- Explain the cause in your answer.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
paho-mqtt==2.1.0
pytest==8.3.3
pytest-randomly==3.16.0

=============== FILE: docker-compose.yml ===============
services:
  mosquitto:
    image: eclipse-mosquitto:2.0.20
    ports: ["1883:1883"]
    volumes:
      - ./tests/mosquitto.conf:/mosquitto/config/mosquitto.conf
      - mosquitto-data:/mosquitto/data
volumes:
  mosquitto-data:

=============== FILE: tests/mosquitto.conf ===============
listener 1883
allow_anonymous true
persistence true
persistence_location /mosquitto/data/

=============== FILE: src/fleet.py ===============
STATUS_TOPIC = "fleet/{device_id}/status"


def announce(client, device_id, status):
    """Publish a device's current status so late subscribers get it too."""
    info = client.publish(STATUS_TOPIC.format(device_id=device_id), status, qos=1, retain=True)
    info.wait_for_publish(timeout=5)

=============== FILE: tests/conftest.py ===============
import queue
import uuid

import paho.mqtt.client as mqtt
import pytest

BROKER = ("localhost", 1883)


class Recorder:
    def __init__(self):
        self.messages = queue.Queue()

    def on_message(self, client, userdata, msg):
        self.messages.put((msg.topic, msg.payload, msg.retain))

    def drain(self, wait=1.0):
        out = []
        try:
            while True:
                out.append(self.messages.get(timeout=wait))
        except queue.Empty:
            return out


@pytest.fixture
def make_client():
    clients = []

    def _make(recorder=None):
        c = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2,
            client_id=f"qa-{uuid.uuid4().hex[:10]}",
            protocol=mqtt.MQTTv5,
        )
        if recorder:
            c.on_message = recorder.on_message
        c.connect(*BROKER)
        c.loop_start()
        clients.append(c)
        return c

    yield _make
    for c in clients:
        c.disconnect()
        c.loop_stop()

=============== FILE: tests/test_presence.py ===============
from fleet import announce
from conftest import Recorder


def test_late_dashboard_gets_current_status(make_client):
    device = make_client()
    announce(device, "dev-7", "online")

    rec = Recorder()
    dashboard = make_client(rec)
    dashboard.subscribe("fleet/dev-7/status", qos=1)
    assert rec.drain() == [("fleet/dev-7/status", b"online", True)]


def test_status_update_replaces_previous(make_client):
    device = make_client()
    announce(device, "dev-9", "online")
    announce(device, "dev-9", "maintenance")

    rec = Recorder()
    make_client(rec).subscribe("fleet/dev-9/status", qos=1)
    assert [m[1] for m in rec.drain()] == [b"maintenance"]


def test_unknown_device_has_no_status(make_client):
    rec = Recorder()
    make_client(rec).subscribe("fleet/+/status", qos=1)
    assert rec.drain() == []

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = src tests
