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
