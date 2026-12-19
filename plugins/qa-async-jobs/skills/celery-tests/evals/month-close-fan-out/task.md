# Unit tests for the month-close task

## Problem Description

`close_month` runs on the 1st and fans out one `send_statement` per account that
needs a statement, then locks the ledger for that month. It has no tests.

I started one: patched `Account.active_in`, called `close_month("2026-11")`, and
the test sat there for about 20 seconds before failing with

```
kombu.exceptions.OperationalError: Error 111 connecting to localhost:6379. Connection refused.
```

CI has no Redis and no worker, and I don't want either for this. What the tests
need to show:

- accounts with a non-zero balance get a statement for the month;
- accounts with a zero balance are skipped, unless they asked for paper statements;
- the ledger for the month is locked once, after the statements have been handed off;
- the return value is the number of statements handed off.

`send_statement` itself is already covered in `tests/test_send_statement.py`.

## Output Specification

Add `tests/test_close_month.py`. Leave `billing/tasks.py` as it is.

## Input Files

Extract the following files before beginning.

=============== FILE: requirements-dev.txt ===============
celery[redis]==5.5.3
pytest==8.4.1

=============== FILE: billing/__init__.py ===============
# statements and month close

=============== FILE: billing/celery_app.py ===============
import os

from celery import Celery

app = Celery("billing", broker=os.environ.get("CELERY_BROKER_URL", "redis://localhost:6379/0"))

=============== FILE: billing/tasks.py ===============
from billing import mailer, statements
from billing.celery_app import app
from billing.models import Account, Ledger


@app.task
def close_month(month):
    handed_off = 0
    for account in Account.active_in(month):
        if account.balance_cents == 0 and not account.paper_statements:
            continue
        send_statement.delay(account.id, month)
        handed_off += 1
    Ledger.lock(month)
    return handed_off


@app.task(bind=True, max_retries=3, rate_limit="20/s")
def send_statement(self, account_id, month):
    pdf = statements.render(account_id, month)
    mailer.send_statement(account_id, month, pdf)

=============== FILE: billing/models.py ===============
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

=============== FILE: tests/test_send_statement.py ===============
from unittest.mock import patch

from billing.tasks import send_statement


@patch("billing.tasks.mailer.send_statement")
@patch("billing.tasks.statements.render", return_value=b"%PDF-1.7")
def test_renders_and_mails_statement(render, send):
    send_statement("acc_1", "2026-11")

    render.assert_called_once_with("acc_1", "2026-11")
    send.assert_called_once_with("acc_1", "2026-11", b"%PDF-1.7")
