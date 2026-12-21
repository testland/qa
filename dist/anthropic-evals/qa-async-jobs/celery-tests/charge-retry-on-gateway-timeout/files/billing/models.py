from billing.db import fetch_one, execute


class Invoice:
    def __init__(self, id, customer_token, amount_cents, status):
        self.id = id
        self.customer_token = customer_token
        self.amount_cents = amount_cents
        self.status = status

    @property
    def paid(self):
        return self.status == "paid"

    @classmethod
    def get(cls, invoice_id):
        return cls(*fetch_one("select id, customer_token, amount_cents, status from invoices where id = %s", [invoice_id]))

    def mark_paid(self, charge_id):
        execute("update invoices set status = 'paid', charge_id = %s where id = %s", [charge_id, self.id])

    def mark_declined(self):
        execute("update invoices set status = 'declined' where id = %s", [self.id])
