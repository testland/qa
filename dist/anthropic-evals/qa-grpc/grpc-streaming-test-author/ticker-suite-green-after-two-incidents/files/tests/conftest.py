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
