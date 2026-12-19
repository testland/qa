from conftest import gql


def test_customer_cannot_read_another_orgs_tickets():
    body = gql("{ tickets { id org_id } }", role="customer", user_id=101, org_id=1)
    assert all(t["org_id"] == 1 for t in body["data"]["tickets"])
