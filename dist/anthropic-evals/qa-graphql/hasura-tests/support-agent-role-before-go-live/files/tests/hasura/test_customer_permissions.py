from conftest import gql


def test_customer_sees_only_own_tickets():
    body = gql("{ tickets { id } }", role="customer", user_id=101)
    assert [t["id"] for t in body["data"]["tickets"]] == [1001]


def test_customer_does_not_see_internal_comments():
    body = gql("{ ticket_comments { id } }", role="customer", user_id=201)
    assert body["data"]["ticket_comments"] == []
