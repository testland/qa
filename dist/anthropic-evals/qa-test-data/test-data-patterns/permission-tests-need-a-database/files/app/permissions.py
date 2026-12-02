INVITER_ROLES = {"admin", "owner"}


def can_export(user):
    return user["status"] == "active" and bool(user["mfa_enabled"])


def can_invite(inviter, org):
    """Rules from the seat-management spec (v3)."""
    if inviter["status"] != "active":
        return False
    if inviter["org_id"] != org["id"]:
        return False
    if inviter["role"] not in INVITER_ROLES:
        return False
    if org["plan"] == "free" and inviter["role"] != "owner":
        return False
    return org["seats_used"] < org["seat_limit"]
