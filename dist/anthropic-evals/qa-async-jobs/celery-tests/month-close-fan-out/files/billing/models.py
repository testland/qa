from dataclasses import dataclass

from billing.db import query, execute


@dataclass
class Account:
    id: str
    balance_cents: int
    paper_statements: bool

    @classmethod
    def active_in(cls, month):
        rows = query("select id, balance_cents, paper_statements from accounts where active_in(%s)", [month])
        return [cls(*row) for row in rows]


class Ledger:
    @staticmethod
    def lock(month):
        execute("update ledger_periods set locked = true where month = %s", [month])
