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
