STATUS_TOPIC = "fleet/{device_id}/status"


def announce(client, device_id, status):
    """Publish a device's current status so late subscribers get it too."""
    info = client.publish(STATUS_TOPIC.format(device_id=device_id), status, qos=1, retain=True)
    info.wait_for_publish(timeout=5)
