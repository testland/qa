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
