# The device-crash test has been xfail for six months

## Problem Description

`tests/test_device_crash.py` is supposed to guard the "device went offline"
path: when a gateway process dies, the broker publishes the gateway's last
will, the alarm service (subscribed live to `fleet/+/status`) raises an alert,
and the fleet dashboard - which subscribes when an operator opens it and shows
each device's current status - shows the device as offline.

The test never saw the `offline` message, on CI or on laptops, so it was marked
`xfail` with "LWT flaky on CI broker". Last week a gateway crashed at a
customer site; the alarm fired, but operators who opened the dashboard
afterwards saw the gateway as online for the rest of the shift.

`src/device_agent.py` is the code that runs on the gateways.

## Output Specification

- Remove the `xfail` and make `tests/test_device_crash.py` test the crash path
  for real, covering both the alarm service and an operator who opens the
  dashboard after the crash.
- Change `src/device_agent.py` if the tests show it is wrong.
- Explain in your answer why the old test never saw the message.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
paho-mqtt==2.1.0
pytest==8.3.3

=============== FILE: tests/mosquitto.conf ===============
listener 1883
allow_anonymous true

=============== FILE: src/device_agent.py ===============
import paho.mqtt.client as mqtt

STATUS = "fleet/{device_id}/status"


def connect_device(device_id, host="localhost", port=1883, keepalive=60):
    """Start a gateway session: register the last will, connect, announce online."""
    client = mqtt.Client(
        mqtt.CallbackAPIVersion.VERSION2,
        client_id=device_id,
        protocol=mqtt.MQTTv5,
    )
    topic = STATUS.format(device_id=device_id)
    client.will_set(topic, "offline", qos=1, retain=False)
    client.connect(host, port, keepalive=keepalive)
    client.loop_start()
    client.publish(topic, "online", qos=1, retain=True).wait_for_publish(timeout=5)
    return client


def shutdown(client, device_id):
    """Planned shutdown (maintenance)."""
    topic = STATUS.format(device_id=device_id)
    client.publish(topic, "maintenance", qos=1, retain=True).wait_for_publish(timeout=5)
    client.disconnect()
    client.loop_stop()

=============== FILE: tests/conftest.py ===============
import queue
import uuid

import paho.mqtt.client as mqtt
import pytest


class Monitor:
    def __init__(self):
        self.q = queue.Queue()
        self.client = mqtt.Client(
            mqtt.CallbackAPIVersion.VERSION2,
            client_id=f"monitor-{uuid.uuid4().hex[:8]}",
            protocol=mqtt.MQTTv5,
        )
        self.client.on_message = lambda c, u, m: self.q.put((m.topic, m.payload, m.retain))

    def start(self, topic_filter):
        self.client.connect("localhost", 1883)
        self.client.loop_start()
        self.client.subscribe(topic_filter, qos=1)

    def wait_for(self, topic, payload, timeout):
        try:
            while True:
                t, p, _ = self.q.get(timeout=timeout)
                if (t, p) == (topic, payload):
                    return True
        except queue.Empty:
            return False

    def stop(self):
        self.client.disconnect()
        self.client.loop_stop()


@pytest.fixture
def monitor():
    m = Monitor()
    m.start("fleet/+/status")
    yield m
    m.stop()

=============== FILE: tests/test_device_crash.py ===============
import pytest

from device_agent import connect_device


@pytest.mark.xfail(reason="LWT flaky on CI broker, see QA-219")
def test_crash_marks_device_offline(monitor):
    device = connect_device("gw-crash-1")
    device.loop_stop()  # simulate the gateway process dying
    assert monitor.wait_for("fleet/gw-crash-1/status", b"offline", timeout=5)

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = src tests
