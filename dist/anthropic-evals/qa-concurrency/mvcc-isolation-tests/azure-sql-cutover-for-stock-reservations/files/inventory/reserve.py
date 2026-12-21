class OutOfStock(Exception):
    pass


def reserve(conn, sku, qty, _after_update=lambda: None):
    """pyodbc connection, autocommit off, default isolation (READ COMMITTED)."""
    cur = conn.cursor()
    cur.execute("SELECT on_hand FROM stock WHERE sku = ?", sku)
    on_hand = cur.fetchone()[0]
    if on_hand < qty:
        conn.rollback()
        raise OutOfStock(sku)
    cur.execute("UPDATE stock SET on_hand = on_hand - ? WHERE sku = ?", qty, sku)
    _after_update()  # test hook
    conn.commit()
