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
