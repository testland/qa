from app.permissions import can_export
from tests.helpers import create_org, create_user


def test_active_user_with_mfa_can_export(db):
    create_org(db)
    user = create_user(db)
    assert can_export(user)


def test_suspended_user_cannot_export(db):
    create_org(db)
    user = create_user(db, status="suspended")
    assert not can_export(user)


def test_user_without_mfa_cannot_export(db):
    create_org(db)
    user = create_user(db, mfa_enabled=0)
    assert not can_export(user)
