ALTER TABLE customers ADD INDEX idx_customers_email (email);
ALTER TABLE customers MODIFY display_name VARCHAR(80) NOT NULL;
ALTER TABLE customers MODIFY bio VARCHAR(700) NULL;
ALTER TABLE customers ADD COLUMN marketing_opt_in TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE customers MODIFY phone VARCHAR(20) NULL;
ALTER TABLE orders ADD CONSTRAINT fk_orders_customer
  FOREIGN KEY (customer_id) REFERENCES customers (id);
ALTER TABLE customer_tags MODIFY label VARCHAR(120) NOT NULL;
