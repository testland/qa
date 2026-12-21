# Before I sign off INC-812: prove the ledger can't deadlock again

## Problem Description

The ledger service froze twice in November (INC-812). The fix that went in last
week sorts the two account locks in `Bank.transfer` so opposite transfers can no
longer grab them in opposite orders. Our QA lead then ran
`tests/test_transfer_stress.py` fifty times in a row, all green, and wants me to
sign the incident off on that basis.

I am the one who has to sign, and I am not comfortable doing it on "it didn't
hang fifty times". I want a test in the suite that would have caught INC-812
before it shipped and will catch the next bug of that kind anywhere in `Bank`,
without depending on the scheduler happening to interleave threads the wrong
way. It has to run in CI in a few seconds and must never be able to hang the
job.

Do not change `bank/ledger.py` in this PR. If the new test finds something, I
want to see it fail on the current code and know exactly what it found; the fix
will be a separate PR.

## Output Specification

- Add `tests/test_ledger_deadlock.py` (pytest, standard library only; `pytest` is how
  CI runs the suite).
- Write `docs/INC-812-signoff.md`: what the new test checks, what it found on the
  current code, and whether INC-812 can be signed off.
- Leave `tests/test_transfer_stress.py` in place.

## Input Files

Extract the following files before beginning.

=============== FILE: pytest.ini ===============
[pytest]
pythonpath = .
testpaths = tests

=============== FILE: bank/__init__.py ===============
"""In-memory ledger used by the settlement service."""

=============== FILE: bank/ledger.py ===============
import threading


class Account:
    def __init__(self, acct_id, balance):
        self.id = acct_id
        self.balance = balance
        self.lock = threading.Lock()


class Bank:
    def __init__(self):
        self.accounts = {}
        self.journal = []
        self.journal_lock = threading.Lock()

    def open(self, acct_id, balance):
        self.accounts[acct_id] = Account(acct_id, balance)

    def transfer(self, src_id, dst_id, amount):
        src, dst = self.accounts[src_id], self.accounts[dst_id]
        # INC-812: always lock the lower account id first
        first, second = sorted((src, dst), key=lambda a: a.id)
        with first.lock:
            with second.lock:
                if src.balance < amount:
                    raise ValueError("insufficient funds")
                src.balance -= amount
                dst.balance += amount
                with self.journal_lock:
                    self.journal.append(("transfer", src_id, dst_id, amount))

    def close_day(self):
        """Snapshot every balance into the journal at end of day."""
        with self.journal_lock:
            for acct in list(self.accounts.values()):
                with acct.lock:
                    self.journal.append(("eod", acct.id, acct.balance))

    def total(self):
        return sum(a.balance for a in self.accounts.values())

=============== FILE: tests/test_transfer_stress.py ===============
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

=============== FILE: docs/INC-812.md ===============
# INC-812 - ledger froze (2026-11-09, 2026-11-23)

Both times: settlement workers stopped making progress, CPU idle, no errors.
py-spy dump from the second occurrence:

    Thread 0x7f3a (worker-3): waiting in transfer (bank/ledger.py) on account 17 lock, holding account 42 lock
    Thread 0x7f3b (worker-6): waiting in transfer (bank/ledger.py) on account 42 lock, holding account 17 lock

Cause: transfer(42 -> 17) and transfer(17 -> 42) taking the account locks in
argument order. Fix (PR 2291, merged 2026-12-11): lock the lower account id first.

Verification: tests/test_transfer_stress.py, 50 consecutive green runs
(2026-12-15).
