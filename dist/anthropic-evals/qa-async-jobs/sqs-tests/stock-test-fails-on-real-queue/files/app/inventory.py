class PgInventory:
    def __init__(self, conn):
        self._conn = conn

    def adjust(self, sku, delta):
        with self._conn.transaction():
            self._conn.execute("update stock set qty = qty + %s where sku = %s", (delta, sku))
