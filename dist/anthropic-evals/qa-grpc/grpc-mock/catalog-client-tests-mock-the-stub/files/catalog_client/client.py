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
