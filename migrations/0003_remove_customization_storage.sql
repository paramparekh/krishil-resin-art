-- Upgrade databases created from the customization preview without losing
-- existing standard orders or quote request headers. This migration is also
-- safe after the clean e-commerce-only 0001 schema.
PRAGMA foreign_keys = OFF;

CREATE TABLE IF NOT EXISTS quote_request_items (
  id TEXT PRIMARY KEY,
  quote_request_id TEXT NOT NULL REFERENCES quote_requests(id),
  product_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE TABLE quote_requests_ecommerce (
  id TEXT PRIMARY KEY,
  request_number TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  customer_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'owner_review',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO quote_requests_ecommerce (
  id, request_number, idempotency_key, customer_name, email, phone,
  customer_note, status, created_at
)
SELECT
  id, request_number, idempotency_key, customer_name, email, phone,
  customer_note, status, created_at
FROM quote_requests;

DROP TABLE quote_requests;
ALTER TABLE quote_requests_ecommerce RENAME TO quote_requests;

CREATE TABLE order_items_ecommerce (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  product_id TEXT NOT NULL,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise INTEGER NOT NULL
);

INSERT INTO order_items_ecommerce (
  id, order_id, product_id, product_name, quantity, unit_price_paise
)
SELECT id, order_id, product_id, product_name, quantity, unit_price_paise
FROM order_items;

DROP TABLE order_items;
ALTER TABLE order_items_ecommerce RENAME TO order_items;

CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at
  ON quote_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_request_items_request
  ON quote_request_items(quote_request_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order
  ON order_items(order_id);

PRAGMA foreign_keys = ON;
