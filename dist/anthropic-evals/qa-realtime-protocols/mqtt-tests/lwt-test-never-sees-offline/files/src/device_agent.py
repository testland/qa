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
