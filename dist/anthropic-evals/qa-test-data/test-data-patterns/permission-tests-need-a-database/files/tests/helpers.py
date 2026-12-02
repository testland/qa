def create_org(db, **overrides):
    org = {"id": 1, "name": "Test Org", "plan": "team", "seat_limit": 10, "seats_used": 3}
    org.update(overrides)
    db.execute(
        "INSERT INTO orgs (id, name, plan, seat_limit, seats_used) "
        "VALUES (:id, :name, :plan, :seat_limit, :seats_used)",
        org,
    )
    return org


def create_user(db, **overrides):
    user = {
        "email": "pat@example.test",
        "full_name": "Pat Example",
        "role": "member",
        "status": "active",
        "org_id": 1,
        "mfa_enabled": 1,
        "created_at": "2026-01-15T09:00:00Z",
    }
    user.update(overrides)
    cur = db.execute(
        "INSERT INTO users (email, full_name, role, status, org_id, mfa_enabled, created_at) "
        "VALUES (:email, :full_name, :role, :status, :org_id, :mfa_enabled, :created_at)",
        user,
    )
    user["id"] = cur.lastrowid
    return user
