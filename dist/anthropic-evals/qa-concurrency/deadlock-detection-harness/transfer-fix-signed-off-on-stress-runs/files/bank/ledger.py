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
