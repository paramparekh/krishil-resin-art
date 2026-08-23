-- Retry and lease metadata for scheduled notification delivery.
ALTER TABLE outbox_events ADD COLUMN next_attempt_at TEXT;
ALTER TABLE outbox_events ADD COLUMN last_error TEXT;
ALTER TABLE outbox_events ADD COLUMN claimed_at TEXT;

CREATE INDEX IF NOT EXISTS idx_outbox_delivery_due
  ON outbox_events(processed_at, next_attempt_at, created_at);
