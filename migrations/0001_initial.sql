PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS product_catalog (
  id TEXT PRIMARY KEY,
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price_paise INTEGER,
  pricing_mode TEXT NOT NULL CHECK (pricing_mode IN ('fixed', 'quote')),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((pricing_mode = 'fixed' AND price_paise >= 0) OR (pricing_mode = 'quote' AND price_paise IS NULL))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  idempotency_key TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  fulfillment_method TEXT NOT NULL CHECK (fulfillment_method IN ('vadodara_pickup', 'shipping_quote')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('cash_on_pickup', 'online_pending', 'quote_required')),
  status TEXT NOT NULL DEFAULT 'received',
  subtotal_paise INTEGER NOT NULL,
  total_paise INTEGER NOT NULL,
  customer_note TEXT NOT NULL DEFAULT '',
  estimated_ready_at TEXT,
  delay_message TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES product_catalog(id),
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  unit_price_paise INTEGER NOT NULL CHECK (unit_price_paise >= 0)
);

CREATE TABLE IF NOT EXISTS quote_requests (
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

CREATE TABLE IF NOT EXISTS quote_request_items (
  id TEXT PRIMARY KEY,
  quote_request_id TEXT NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  product_id TEXT NOT NULL REFERENCES product_catalog(id),
  quantity INTEGER NOT NULL CHECK (quantity > 0)
);

CREATE TABLE IF NOT EXISTS order_status_history (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id),
  status TEXT NOT NULL,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS outbox_events (
  id TEXT PRIMARY KEY,
  event_type TEXT NOT NULL,
  aggregate_id TEXT NOT NULL,
  payload_json TEXT NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0,
  processed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT OR IGNORE INTO product_catalog (id, slug, name, category, price_paise, pricing_mode, sort_order) VALUES
  ('mantra-frame', 'shree-krishna-mantra-frame', 'Shree Krishna Mantra Frame', 'Devotional', 149900, 'fixed', 10),
  ('wall-clock', 'emerald-bloom-wall-clock', 'Emerald Bloom Wall Clock', 'Home Decor', 219900, 'fixed', 20),
  ('couple-frame', 'forever-us-couple-frame', 'Forever Us Photo Frame', 'Frames', 179900, 'fixed', 30),
  ('nameplate', 'botanical-welcome-nameplate', 'Botanical Welcome Nameplate', 'Home Decor', 249900, 'fixed', 40),
  ('bookmark', 'pressed-flower-bookmark', 'Pressed Flower Bookmark', 'Keepsakes', 29900, 'fixed', 50),
  ('pooja-thali', 'pearl-premium-pooja-thali', 'Pearl Premium Pooja Thali', 'Devotional', 189900, 'fixed', 60),
  ('coasters', 'ocean-gilded-coaster-set', 'Ocean Gilded Coaster Set', 'Gifting', 89900, 'fixed', 70),
  ('varmala', 'varmala-preservation-frame', 'Varmala Preservation Frame', 'Keepsakes', NULL, 'quote', 80);

CREATE INDEX IF NOT EXISTS idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_email_reference ON orders(email, order_number);
CREATE INDEX IF NOT EXISTS idx_quote_requests_created_at ON quote_requests(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_request_items_quote ON quote_request_items(quote_request_id);
CREATE INDEX IF NOT EXISTS idx_order_status_history_order ON order_status_history(order_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_outbox_unprocessed ON outbox_events(processed_at, created_at);
