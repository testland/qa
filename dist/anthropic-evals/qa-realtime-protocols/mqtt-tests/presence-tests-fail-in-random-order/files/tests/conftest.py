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
