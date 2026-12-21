from conftest import gql

AGENT = {"role": "support_agent", "user_id": 11, "org_id": 1}


def test_open_queue_lists_org_tickets_with_assignees():
    body = gql(
        '{ tickets(where: {status: {_eq: "open"}}, order_by: {id: asc}) { id assignee_id } }',
        **AGENT,
    )
    assert body["data"]["tickets"] == [
        {"id": 1001, "assignee_id": 11},
        {"id": 1002, "assignee_id": 12},
    ]


def test_agent_can_close_ticket():
    body = gql(
        'mutation { update_tickets_by_pk(pk_columns: {id: 1001}, _set: {status: "closed"}) { id status } }',
        **AGENT,
    )
    assert body["data"]["update_tickets_by_pk"] == {"id": 1001, "status": "closed"}
