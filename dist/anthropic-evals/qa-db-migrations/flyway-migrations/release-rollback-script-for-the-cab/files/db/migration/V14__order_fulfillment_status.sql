ALTER TABLE orders ADD COLUMN fulfillment_status text NOT NULL DEFAULT 'pending';
UPDATE orders SET fulfillment_status = 'shipped' WHERE shipped_at IS NOT NULL;
CREATE INDEX idx_orders_fulfillment_status ON orders (fulfillment_status);
