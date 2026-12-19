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
