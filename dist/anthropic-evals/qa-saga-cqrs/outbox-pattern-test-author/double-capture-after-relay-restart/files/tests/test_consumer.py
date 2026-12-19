from app.db import connect
from app.payments_consumer import PaymentsConsumer
from fakes import FakePsp

MESSAGE = {
    "id": "m-1",
    "type": "PaymentRequested",
    "aggregate_id": "o-1",
    "payload": {"order_id": "o-1", "amount_cents": 4200},
    "published_at": 1765854000.0,
}


def test_consumer_captures_a_payment_request():
    psp = FakePsp()
    assert PaymentsConsumer(connect(), psp).handle(dict(MESSAGE)) is True
    assert psp.captures == [("o-1", 4200)]


def test_consumer_ignores_a_redelivered_message():
    conn, psp = connect(), FakePsp()
    consumer = PaymentsConsumer(conn, psp)
    consumer.handle(dict(MESSAGE))
    assert consumer.handle(dict(MESSAGE)) is False
    assert psp.captures == [("o-1", 4200)]
