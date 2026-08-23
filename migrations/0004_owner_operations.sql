-- Forward-only owner operations and catalogue expansion. All additions are
-- nullable or have defaults so preview orders and inquiries remain intact.
PRAGMA foreign_keys = ON;

ALTER TABLE product_catalog ADD COLUMN short_description TEXT NOT NULL DEFAULT '';
ALTER TABLE product_catalog ADD COLUMN description TEXT NOT NULL DEFAULT '';
ALTER TABLE product_catalog ADD COLUMN featured INTEGER NOT NULL DEFAULT 0 CHECK (featured IN (0, 1));
ALTER TABLE product_catalog ADD COLUMN stock_status TEXT NOT NULL DEFAULT 'made_to_order' CHECK (stock_status IN ('ready', 'made_to_order', 'out_of_stock'));
ALTER TABLE product_catalog ADD COLUMN lead_time_days INTEGER NOT NULL DEFAULT 7 CHECK (lead_time_days >= 0 AND lead_time_days <= 365);
ALTER TABLE product_catalog ADD COLUMN care_instructions TEXT NOT NULL DEFAULT '';
ALTER TABLE product_catalog ADD COLUMN image_key TEXT;
ALTER TABLE product_catalog ADD COLUMN image_url TEXT;

ALTER TABLE order_status_history ADD COLUMN actor_email TEXT;

ALTER TABLE quote_requests ADD COLUMN quoted_price_paise INTEGER CHECK (quoted_price_paise IS NULL OR quoted_price_paise >= 0);
ALTER TABLE quote_requests ADD COLUMN estimated_ready_at TEXT;
ALTER TABLE quote_requests ADD COLUMN updated_at TEXT;
UPDATE quote_requests SET updated_at = created_at WHERE updated_at IS NULL;

CREATE TABLE IF NOT EXISTS quote_status_history (
  id TEXT PRIMARY KEY,
  quote_request_id TEXT NOT NULL REFERENCES quote_requests(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  actor_email TEXT,
  quoted_price_paise INTEGER,
  estimated_ready_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO quote_status_history (id, quote_request_id, status, note, actor_email, quoted_price_paise, estimated_ready_at, created_at)
SELECT lower(hex(randomblob(16))), id, status, 'Quote request received', NULL, quoted_price_paise, estimated_ready_at, created_at
FROM quote_requests
WHERE NOT EXISTS (
  SELECT 1 FROM quote_status_history qsh WHERE qsh.quote_request_id = quote_requests.id
);

UPDATE product_catalog
SET short_description = CASE id
    WHEN 'mantra-frame' THEN 'A handcrafted devotional resin frame for peaceful spaces.'
    WHEN 'wall-clock' THEN 'A functional resin statement clock with botanical detail.'
    WHEN 'couple-frame' THEN 'A handcrafted keepsake frame celebrating togetherness.'
    WHEN 'nameplate' THEN 'A welcoming botanical resin nameplate for your entrance.'
    WHEN 'bookmark' THEN 'A lightweight pressed-flower resin bookmark.'
    WHEN 'pooja-thali' THEN 'An elegant resin pooja thali finished with pearl details.'
    WHEN 'coasters' THEN 'A coordinated set of ocean-inspired gilded coasters.'
    WHEN 'varmala' THEN 'Preserve wedding garlands in a handcrafted resin keepsake.'
    ELSE short_description
  END,
  description = CASE WHEN description = '' THEN name || ' is handcrafted by Krishil Resin Art in Vadodara. Natural variations make every piece unique.' ELSE description END,
  care_instructions = CASE WHEN care_instructions = '' THEN 'Keep away from direct heat and prolonged sunlight. Wipe gently with a soft, dry cloth.' ELSE care_instructions END;

CREATE INDEX IF NOT EXISTS idx_orders_status_created ON orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_requests_status_created ON quote_requests(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quote_status_history_quote ON quote_status_history(quote_request_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_product_catalog_active_sort ON product_catalog(active, sort_order, name);
