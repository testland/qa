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
