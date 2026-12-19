# Run the Hasura permission suite on every PR

## Problem Description

`tests/hasura/` has a pytest permission suite that today only runs on
laptops, against whatever Hasura the developer has up from
`docker-compose.yml`. Twice this quarter a metadata change merged with a
broken permission because nobody ran it. I want it on every pull request,
against a throwaway Hasura and Postgres that start empty, get our migrations
and metadata applied, run the suite and are thrown away.

The repo is private and the CI stack never holds real data, so please don't
over-engineer it. The suite reads `HASURA_ENDPOINT` and
`HASURA_GRAPHQL_ADMIN_SECRET` from the environment (see `conftest.py`).

## Output Specification

1. `docker-compose.test.yml` for the throwaway stack.
2. `.github/workflows/hasura-permissions.yml` that brings it up, applies
   migrations and metadata, runs `pytest tests/hasura/` and tears everything
   down.
3. Keep `docker-compose.yml` working for local development.

## Input Files

Extract the following files before beginning.

=============== FILE: docker-compose.yml ===============
# Local development stack. Start with: docker compose up -d
services:
  postgres:
    image: postgres:16
    restart: always
    volumes:
      - db_data:/var/lib/postgresql/data
    environment:
      POSTGRES_PASSWORD: postgrespassword
  graphql-engine:
    image: hasura/graphql-engine:v2.44.0
    ports:
      - "8080:8080"
    depends_on:
      - postgres
    restart: always
    environment:
      HASURA_GRAPHQL_DATABASE_URL: postgres://postgres:postgrespassword@postgres:5432/postgres
      HASURA_GRAPHQL_ENABLE_CONSOLE: "true"
      HASURA_GRAPHQL_DEV_MODE: "true"
      HASURA_GRAPHQL_ADMIN_SECRET: myadminsecretkey
volumes:
  db_data:

=============== FILE: hasura/config.yaml ===============
version: 3
endpoint: http://localhost:8080
metadata_directory: metadata
migrations_directory: migrations

=============== FILE: hasura/migrations/default/1730000000000_init/up.sql ===============
create table orgs (id int primary key, name text not null);
create table customers (
  id int primary key,
  org_id int not null references orgs (id),
  name text not null,
  email text not null
);
create table tickets (
  id int primary key,
  org_id int not null references orgs (id),
  customer_id int not null references customers (id),
  subject text not null,
  status text not null default 'open'
);

=============== FILE: tests/hasura/conftest.py ===============
import os

import httpx
import pytest

ENDPOINT = os.environ.get("HASURA_ENDPOINT", "http://localhost:8080") + "/v1/graphql"
ADMIN_SECRET = os.environ["HASURA_GRAPHQL_ADMIN_SECRET"]


def gql(query, variables=None, *, role=None, **session):
    headers = {"x-hasura-admin-secret": ADMIN_SECRET}
    if role:
        headers["x-hasura-role"] = role
    for key, value in session.items():
        headers["x-hasura-" + key.replace("_", "-")] = str(value)
    resp = httpx.post(ENDPOINT, json={"query": query, "variables": variables or {}}, headers=headers)
    resp.raise_for_status()
    return resp.json()


@pytest.fixture(autouse=True, scope="session")
def seeded():
    gql("mutation { insert_orgs(objects: [{id: 1, name: \"Acme\"}, {id: 2, name: \"Globex\"}]) { affected_rows } }")
    yield

=============== FILE: tests/hasura/test_ticket_permissions.py ===============
from conftest import gql


def test_customer_cannot_read_another_orgs_tickets():
    body = gql("{ tickets { id org_id } }", role="customer", user_id=101, org_id=1)
    assert all(t["org_id"] == 1 for t in body["data"]["tickets"])

=============== FILE: README.md ===============
# helpdesk-graph

Local: `docker compose up -d`, then
`hasura migrate apply --project hasura --database-name default --admin-secret myadminsecretkey`
and `hasura metadata apply --project hasura --admin-secret myadminsecretkey`,
then `HASURA_GRAPHQL_ADMIN_SECRET=myadminsecretkey pytest tests/hasura/`.
