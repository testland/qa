def find_active_users(conn, org_id):
    rows = conn.execute(
        "SELECT * FROM users WHERE org_id = ? AND status = 'active' ORDER BY id",
        (org_id,),
    ).fetchall()
    return [dict(r) for r in rows]
