# Cover retry, deadline and unmapped errors in the catalog client

## Problem Description

`CatalogClient` is the thin wrapper checkout uses to call the catalog gRPC
service. It sets a per-call deadline, maps NOT_FOUND to `ProductNotFound`,
retries once on UNAVAILABLE, and turns anything else into `CatalogError`.

Only the happy path and NOT_FOUND are tested. Before we lower the deadline
from 500 ms to 200 ms for the holiday traffic, I want the rest of its
behaviour covered: the single retry on UNAVAILABLE (and that it gives up after
the second failure), a slow catalog making the call give up at the deadline
instead of hanging checkout, and an unmapped status such as PERMISSION_DENIED
coming out as `CatalogError` with the right code.

The `catalog_pb2*.py` modules are generated from `proto/catalog.proto` by
`make proto` in CI. grpcio is not installed in this sandbox, so you will not
be able to run the suite here.

## Output Specification

- Add the new tests under `tests/` (new files or additions to the existing
  ones, plus any shared fixtures in `tests/conftest.py`).
- Do not change `catalog_client/client.py` unless a test you write shows it is
  wrong; if you change it, say why.

## Input Files

Extract the following files before beginning.

=============== FILE: proto/catalog.proto ===============
syntax = "proto3";

package catalog.v1;

service CatalogService {
  rpc GetProduct(GetProductRequest) returns (GetProductResponse);
}

message GetProductRequest {
  string sku = 1;
}

message GetProductResponse {
  string sku = 1;
  string title = 2;
  int64 price_minor_units = 3;
}

=============== FILE: catalog_client/client.py ===============
import grpc

from catalog_client import catalog_pb2, catalog_pb2_grpc


class ProductNotFound(Exception):
    pass


class CatalogError(Exception):
    def __init__(self, code):
        super().__init__(f"catalog call failed: {code.name}")
        self.code = code


class CatalogClient:
    def __init__(self, channel, timeout_s=0.5):
        self._stub = catalog_pb2_grpc.CatalogServiceStub(channel)
        self._timeout_s = timeout_s

    def _call(self, sku):
        return self._stub.GetProduct(
            catalog_pb2.GetProductRequest(sku=sku), timeout=self._timeout_s
        )

    def get_product(self, sku):
        try:
            try:
                return self._call(sku)
            except grpc.RpcError as e:
                if e.code() != grpc.StatusCode.UNAVAILABLE:
                    raise
                return self._call(sku)
        except grpc.RpcError as e:
            if e.code() == grpc.StatusCode.NOT_FOUND:
                raise ProductNotFound(sku) from e
            raise CatalogError(e.code()) from e

=============== FILE: tests/test_client.py ===============
from unittest.mock import MagicMock

import grpc
import pytest

from catalog_client import catalog_pb2
from catalog_client.client import CatalogClient, ProductNotFound


class FakeRpcError(grpc.RpcError):
    def __init__(self, code):
        self._code = code

    def code(self):
        return self._code


def make_client():
    client = CatalogClient(channel=MagicMock())
    client._stub = MagicMock()
    return client


def test_returns_product():
    client = make_client()
    client._stub.GetProduct.return_value = catalog_pb2.GetProductResponse(
        sku="SKU-1", title="Mug", price_minor_units=1299
    )
    assert client.get_product("SKU-1").title == "Mug"


def test_not_found_maps_to_domain_error():
    client = make_client()
    client._stub.GetProduct.side_effect = FakeRpcError(grpc.StatusCode.NOT_FOUND)
    with pytest.raises(ProductNotFound):
        client.get_product("SKU-404")
