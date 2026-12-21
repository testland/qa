# Permission tests for ticket reassignment

## Problem Description

The agent console now lets a support agent hand a ticket to another agent.
The rule, enforced by the `support_agent` update permission on `tickets`
(`hasura/metadata/.../public_tickets.yaml`), is:

1. an agent can reassign a ticket of their own org to another agent of the
   same org;
2. an agent cannot touch another org's ticket at all;
3. an agent cannot hand one of their tickets to an agent from another org.

Please add the permission tests for those three. The suite runs against a
CI Hasura that has `tests/hasura/seed.sql` loaded once before pytest starts;
`tests/hasura/test_agent_tickets.py` is what we have so far for agents.

## Output Specification

Add `tests/hasura/test_agent_reassignment.py`. You may add fixtures to
`tests/hasura/conftest.py`. Do not change the metadata or `seed.sql`.

## Input Files

Extract the following files before beginning.

=============== FILE: hasura/metadata/databases/default/tables/public_tickets.yaml ===============
table: { name: tickets, schema: public }
object_relationships:
  - name: assignee
    using: { foreign_key_constraint_on: assignee_id }
select_permissions:
  - role: support_agent
    permission:
      columns: [id, org_id, subject, status, assignee_id]
      filter: { org_id: { _eq: X-Hasura-Org-Id } }
update_permissions:
  - role: support_agent
    permission:
      columns: [status, assignee_id]
      filter: { org_id: { _eq: X-Hasura-Org-Id } }
      check:
        _and:
          - org_id: { _eq: X-Hasura-Org-Id }
          - assignee: { org_id: { _eq: X-Hasura-Org-Id } }

=============== FILE: tests/hasura/seed.sql ===============
insert into orgs (id, name) values (1, 'Acme'), (2, 'Globex');
insert into agents (id, org_id, name) values
  (11, 1, 'Ines'), (12, 1, 'Tomas'), (21, 2, 'Wen');
insert into tickets (id, org_id, subject, status, assignee_id) values
  (1001, 1, 'Login fails', 'open', 11),
  (1002, 1, 'Export is slow', 'open', 12),
  (2001, 2, 'Invoice wrong', 'open', 21);

=============== FILE: tests/hasura/conftest.py ===============
import os

import httpx

ENDPOINT = os.environ.get("HASURA_ENDPOINT", "http://localhost:8080") + "/v1/graphql"
ADMIN_SECRET = os.environ["HASURA_GRAPHQL_ADMIN_SECRET"]


def gql(query, variables=None, *, role=None, **session):
    """POST to Hasura. Pass role= and session values (user_id=, org_id=) to act as a role."""
    headers = {"x-hasura-admin-secret": ADMIN_SECRET}
    if role:
        headers["x-hasura-role"] = role
    for key, value in session.items():
        headers["x-hasura-" + key.replace("_", "-")] = str(value)
    resp = httpx.post(ENDPOINT, json={"query": query, "variables": variables or {}}, headers=headers)
    resp.raise_for_status()
    return resp.json()

=============== FILE: tests/hasura/test_agent_tickets.py ===============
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
