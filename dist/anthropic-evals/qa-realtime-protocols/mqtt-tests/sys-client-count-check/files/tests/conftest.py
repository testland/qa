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
