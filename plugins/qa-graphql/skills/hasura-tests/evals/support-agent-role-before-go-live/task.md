# support_agent role goes live Monday - needs permission tests

## Problem Description

PR 512 added a `support_agent` role to the helpdesk Hasura metadata so our
partner organisations' agents can work their own tickets. It goes live
Monday. The only permission tests we have are for the `customer` role
(`tests/hasura/test_customer_permissions.py`); nothing covers the new role.

Agents carry `X-Hasura-User-Id` and `X-Hasura-Org-Id` in their session. CI
brings up a fresh Hasura with the metadata in `hasura/metadata/` and loads
`tests/hasura/seed.sql` before pytest runs.

## Output Specification

Write the permission tests for `support_agent` under `tests/hasura/`, using
the existing `gql()` helper. Do not change the metadata.

## Input Files

Extract the following files before beginning.

=============== FILE: hasura/metadata/databases/default/tables/public_tickets.yaml ===============
table: { name: tickets, schema: public }
select_permissions:
  - role: customer
    permission:
      columns: [id, subject, status, created_at]
      filter: { customer_id: { _eq: X-Hasura-User-Id } }
  - role: support_agent
    permission:
      columns: [id, org_id, customer_id, subject, status, priority, assignee_id, created_at]
      filter: { org_id: { _eq: X-Hasura-Org-Id } }
insert_permissions:
  - role: customer
    permission:
      columns: [subject, org_id]
      set: { customer_id: X-Hasura-User-Id }
      check: { customer_id: { _eq: X-Hasura-User-Id } }
update_permissions:
  - role: support_agent
    permission:
      columns: [status, assignee_id]
      filter: { org_id: { _eq: X-Hasura-Org-Id } }
      check: { org_id: { _eq: X-Hasura-Org-Id } }

=============== FILE: hasura/metadata/databases/default/tables/public_ticket_comments.yaml ===============
table: { name: ticket_comments, schema: public }
object_relationships:
  - name: ticket
    using: { foreign_key_constraint_on: ticket_id }
select_permissions:
  - role: customer
    permission:
      columns: [id, ticket_id, body, created_at]
      filter:
        _and:
          - ticket: { customer_id: { _eq: X-Hasura-User-Id } }
          - internal: { _eq: false }
  - role: support_agent
    permission:
      columns: [id, ticket_id, author_id, body, internal, created_at]
      filter: { ticket: { org_id: { _eq: X-Hasura-Org-Id } } }
insert_permissions:
  - role: support_agent
    permission:
      columns: [ticket_id, body, internal]
      set: { author_id: X-Hasura-User-Id }
      check: { ticket: { org_id: { _eq: X-Hasura-Org-Id } } }

=============== FILE: hasura/metadata/databases/default/tables/public_customers.yaml ===============
table: { name: customers, schema: public }
select_permissions:
  - role: customer
    permission:
      columns: [id, name, email, phone]
      filter: { id: { _eq: X-Hasura-User-Id } }
  - role: support_agent
    permission:
      columns: [id, org_id, name]
      filter: { org_id: { _eq: X-Hasura-Org-Id } }

=============== FILE: tests/hasura/seed.sql ===============
insert into orgs (id, name) values (1, 'Acme'), (2, 'Globex');
insert into customers (id, org_id, name, email, phone) values
  (101, 1, 'Ana Ruiz', 'ana@example.test', '+1-555-0101'),
  (201, 2, 'Bo Chen', 'bo@example.test', '+1-555-0201');
insert into agents (id, org_id, name) values (11, 1, 'Agent Acme'), (21, 2, 'Agent Globex');
insert into tickets (id, org_id, customer_id, subject, status, priority) values
  (1001, 1, 101, 'Login fails', 'open', 'high'),
  (2001, 2, 201, 'Invoice wrong', 'open', 'low');
insert into ticket_comments (id, ticket_id, author_id, body, internal) values
  (5001, 1001, 11, 'Looking into it', false),
  (5002, 2001, 21, 'Customer is VIP', true);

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

=============== FILE: tests/hasura/test_customer_permissions.py ===============
from conftest import gql


def test_customer_sees_only_own_tickets():
    body = gql("{ tickets { id } }", role="customer", user_id=101)
    assert [t["id"] for t in body["data"]["tickets"]] == [1001]


def test_customer_does_not_see_internal_comments():
    body = gql("{ ticket_comments { id } }", role="customer", user_id=201)
    assert body["data"]["ticket_comments"] == []
