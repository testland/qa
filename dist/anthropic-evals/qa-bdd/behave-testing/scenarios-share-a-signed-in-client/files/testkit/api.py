"""HTTP client for the shop API used by the behave steps."""
from testkit.http import Session


class ApiClient:
    def __init__(self, base_url):
        self.base_url = base_url
        self.http = Session(base_url)
        self.token = None

    def login(self, username):
        """POST /sessions. About 2 s: the server hashes the password."""
        reply = self.http.post("/sessions", {"username": username, "password": "test-pass"})
        self.token = reply.json["token"]
        self.http.headers["Authorization"] = f"Bearer {self.token}"

    def add_to_cart(self, sku):
        """The cart lives on the server and belongs to the session token."""
        return self.http.post("/cart/items", {"sku": sku})

    def cart_items(self):
        return self.http.get("/cart/items").json["items"]

    def clear_cart(self):
        """DELETE /cart/items. Fast; empties this session's cart."""
        return self.http.delete("/cart/items")

    def place_order(self):
        return self.http.post("/orders", {})
