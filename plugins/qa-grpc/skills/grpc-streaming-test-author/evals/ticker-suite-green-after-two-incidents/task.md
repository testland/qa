# Ticker consumer suite is green but missed two incidents

## Problem Description

`ticker_client/consumer.py` reads the `TickerService.Subscribe` stream and
hands ticks to the pricing engine. Its test suite runs the real client
against an in-process fake server and has been green all along, yet last
month we had two incidents in this code path:

1. A batch of ticks arrived with a gap in the sequence numbers and reached
   the pricing engine anyway.
2. The upstream feed stalled mid-stream after a few ticks. Nothing in the
   suite told us whether the consumer gives up at its deadline with a clear
   error or just sits there, and we lost an hour finding out.

`test_collect_stops_at_max` also fails on CI every week or two and passes on
re-run.

I want this suite to cover what a server-streaming call can actually do to
the consumer, not just these two incidents. Change the fake server if you
need to. Leave `consumer.py` alone unless a test shows it is wrong; if you
change it, say why.

The generated `ticker_pb2*.py` modules come from `make proto` in CI, and
grpcio is not installed in this sandbox, so you won't be able to run the
suite here.

## Output Specification

- Update `tests/conftest.py` and `tests/test_consumer.py` (add files under
  `tests/` if you prefer).
- Add `tests/README.md` listing which stream behaviours the suite now covers
  and which it deliberately does not.

## Input Files

Extract the following files before beginning.

=============== FILE: proto/ticker.proto ===============
syntax = "proto3";

package ticker.v1;

service TickerService {
  rpc Subscribe(SubscribeRequest) returns (stream Tick);
}

message SubscribeRequest {
  string symbol = 1;
}

message Tick {
  int64 seq = 1;
  string symbol = 2;
  int64 price_micros = 3;
}

=============== FILE: ticker_client/consumer.py ===============
import grpc

from ticker_client import ticker_pb2


class TickGap(Exception):
    pass


class StreamFailed(Exception):
    def __init__(self, code):
        super().__init__(f"stream failed: {code.name}")
        self.code = code


def collect(stub, symbol, max_ticks, timeout_s=5.0):
    """Read up to max_ticks ticks, in order, from one Subscribe call."""
    call = stub.Subscribe(ticker_pb2.SubscribeRequest(symbol=symbol), timeout=timeout_s)
    ticks = []
    last_seq = 0
    try:
        for tick in call:
            if tick.seq != last_seq + 1:
                call.cancel()
                raise TickGap(f"expected seq {last_seq + 1}, got {tick.seq}")
            ticks.append(tick)
            last_seq = tick.seq
            if len(ticks) >= max_ticks:
                call.cancel()
                break
    except grpc.RpcError as e:
        raise StreamFailed(e.code()) from e
    return ticks

=============== FILE: tests/conftest.py ===============
import time
from concurrent import futures

import grpc
import pytest

from ticker_client import ticker_pb2_grpc


class FakeTicker(ticker_pb2_grpc.TickerServiceServicer):
    def __init__(self):
        self.ticks = []
        self.delay_s = 0.0
        self.rpc_ended = False

    def Subscribe(self, request, context):
        context.add_callback(self._ended)
        for tick in self.ticks:
            if self.delay_s:
                time.sleep(self.delay_s)
            yield tick

    def _ended(self):
        self.rpc_ended = True


@pytest.fixture
def fake():
    return FakeTicker()


@pytest.fixture
def stub(fake):
    server = grpc.server(futures.ThreadPoolExecutor(max_workers=4))
    ticker_pb2_grpc.add_TickerServiceServicer_to_server(fake, server)
    port = server.add_insecure_port("localhost:0")
    server.start()
    channel = grpc.insecure_channel(f"localhost:{port}")
    yield ticker_pb2_grpc.TickerServiceStub(channel)
    channel.close()
    server.stop(grace=0)

=============== FILE: tests/test_consumer.py ===============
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
