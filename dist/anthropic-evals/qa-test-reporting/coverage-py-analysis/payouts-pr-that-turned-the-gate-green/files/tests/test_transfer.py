from payouts.transfer import TransferService

from fakes import FakeGateway, FakeLedger


def test_successful_transfer_is_recorded():
    gateway = FakeGateway(["BNK-1001"])
    ledger = FakeLedger()

    ref = TransferService(gateway, ledger).send("po_1", "DE89-0001", 12_500)

    assert ref == "BNK-1001"
    assert ledger.rows == [("po_1", "sent", "BNK-1001")]


def test_payout_id_is_the_idempotency_key():
    gateway = FakeGateway(["BNK-1002"])

    TransferService(gateway, FakeLedger()).send("po_2", "DE89-0002", 900)

    assert gateway.calls == [("DE89-0002", 900, "po_2")]
