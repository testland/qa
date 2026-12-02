from app.repository import find_active_users
from tests.helpers import create_org, create_user


def test_find_active_users_skips_suspended(db):
    create_org(db)
    create_user(db, email="ana@example.test")
    create_user(db, email="ben@example.test", status="suspended")
    assert [u["email"] for u in find_active_users(db, 1)] == ["ana@example.test"]


def test_find_active_users_is_scoped_to_the_org(db):
    create_org(db)
    create_org(db, id=2, name="Other Org")
    create_user(db, email="ana@example.test")
    create_user(db, email="cy@example.test", org_id=2)
    assert [u["email"] for u in find_active_users(db, 2)] == ["cy@example.test"]
