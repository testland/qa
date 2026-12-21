import time

import psycopg


class SoldOut(Exception):
    pass


def book_seat(conn, flight_id, passenger, _after_read=lambda: None):
    """Connections are opened at REPEATABLE READ (see db.py)."""
    cur = conn.cursor()
    cur.execute("SELECT seats_left FROM flights WHERE id = %s", (flight_id,))
    (seats_left,) = cur.fetchone()
    _after_read()  # test hook
    if seats_left <= 0:
        conn.rollback()
        raise SoldOut(flight_id)
    cur.execute("UPDATE flights SET seats_left = %s WHERE id = %s",
                (seats_left - 1, flight_id))
    cur.execute("INSERT INTO bookings (flight_id, passenger) VALUES (%s, %s)",
                (flight_id, passenger))
    conn.commit()


def with_retry(conn, fn, attempts=5):
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except psycopg.errors.SerializationFailure:
            conn.rollback()
            if attempt == attempts:
                raise
            time.sleep(0.01 * 2 ** attempt)
