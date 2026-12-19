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
