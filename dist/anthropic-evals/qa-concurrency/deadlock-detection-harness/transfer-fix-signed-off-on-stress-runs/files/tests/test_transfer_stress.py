import random
import threading
import time

from bank.ledger import Bank


def test_opposite_transfers_do_not_deadlock():
    bank = Bank()
    for acct_id in range(1, 6):
        bank.open(acct_id, 1_000)
    stop = time.monotonic() + 1.5

    def worker(seed):
        rnd = random.Random(seed)
        while time.monotonic() < stop:
            a, b = rnd.sample(range(1, 6), 2)
            try:
                bank.transfer(a, b, rnd.randint(1, 5))
            except ValueError:
                pass

    threads = [threading.Thread(target=worker, args=(i,), daemon=True) for i in range(8)]
    for t in threads:
        t.start()
    for t in threads:
        t.join(timeout=10)

    assert not any(t.is_alive() for t in threads), "transfer threads hung"
    assert bank.total() == 5_000
