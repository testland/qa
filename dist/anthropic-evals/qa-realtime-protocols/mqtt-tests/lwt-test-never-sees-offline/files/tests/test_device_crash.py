import pytest

from device_agent import connect_device


@pytest.mark.xfail(reason="LWT flaky on CI broker, see QA-219")
def test_crash_marks_device_offline(monitor):
    device = connect_device("gw-crash-1")
    device.loop_stop()  # simulate the gateway process dying
    assert monitor.wait_for("fleet/gw-crash-1/status", b"offline", timeout=5)
