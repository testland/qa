from app.notifications import dispatch_notice, slot_confirmation


def test_dispatch_notice_mentions_order(client):
    dispatch_notice(client, "+447700900123", "A-1001")
    assert "A-1001" in client.messages.sent[0]["body"]


def test_slot_confirmation_asks_for_reply(client):
    slot_confirmation(client, "+15125550147", "Tue 10:00-12:00")
    assert "Reply YES" in client.messages.sent[0]["body"]
