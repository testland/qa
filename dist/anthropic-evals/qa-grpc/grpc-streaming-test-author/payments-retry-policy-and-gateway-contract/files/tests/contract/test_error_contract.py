import json
import os
import pathlib
import urllib.error
import urllib.request

import pytest

GATEWAY_URL = os.environ.get("GATEWAY_URL")
CONTRACT = json.loads((pathlib.Path(__file__).parent / "error_contract.json").read_text())

pytestmark = pytest.mark.skipif(not GATEWAY_URL, reason="GATEWAY_URL not set")


@pytest.mark.parametrize("row", CONTRACT, ids=[r["case"] for r in CONTRACT])
def test_gateway_maps_grpc_code_to_http_status(row):
    # The staging payments server has a test hook that answers this route
    # with the requested gRPC code.
    req = urllib.request.Request(
        f"{GATEWAY_URL}/v1/test-hooks/fail-with/{row['grpc']}", method="POST", data=b"{}"
    )
    try:
        status = urllib.request.urlopen(req, timeout=5).status
    except urllib.error.HTTPError as e:
        status = e.code
    assert status == row["http"]
