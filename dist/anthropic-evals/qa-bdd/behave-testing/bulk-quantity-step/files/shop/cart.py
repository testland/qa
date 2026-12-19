CATALOG = {"BOOK-001": 24.99, "PEN-014": 1.50, "MUG-220": 8.00}
BULK_THRESHOLD = 10
BULK_DISCOUNT = 0.15


class Cart:
    def __init__(self):
        self.lines = {}

    def add(self, sku, qty=1):
        if sku not in CATALOG:
            raise KeyError(f"unknown SKU {sku}")
        self.lines[sku] = self.lines.get(sku, 0) + qty

    def total(self):
        total = 0.0
        for sku, qty in self.lines.items():
            line = CATALOG[sku] * qty
            if qty >= BULK_THRESHOLD:
                line *= 1 - BULK_DISCOUNT
            total += line
        return round(total, 2)
