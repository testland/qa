import time

from ticker_client.consumer import collect
from ticker_client.ticker_pb2 import Tick


def test_collect_returns_ticks(fake, stub):
    fake.ticks = [Tick(seq=1, symbol="ACME"), Tick(seq=2, symbol="ACME"), Tick(seq=3, symbol="ACME")]
    ticks = collect(stub, "ACME", max_ticks=10)
    assert ticks[-1].seq == 3


def test_collect_stops_at_max(fake, stub):
    fake.ticks = [Tick(seq=i, symbol="ACME") for i in range(1, 51)]
    fake.delay_s = 0.05
    ticks = collect(stub, "ACME", max_ticks=2)
    time.sleep(0.2)  # give the server time to notice the cancel
    assert len(ticks) == 2
    assert fake.rpc_ended
