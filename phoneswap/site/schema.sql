-- D1 schema. Run once:  wrangler d1 execute phoneswap --file=site/schema.sql
CREATE TABLE IF NOT EXISTS listings (
  id           TEXT PRIMARY KEY,
  model        TEXT NOT NULL,
  storage      TEXT,
  color        TEXT,
  price        INTEGER NOT NULL,
  mmk          TEXT,
  phone        TEXT,              -- seller contact, never shown publicly
  imei_last4   TEXT,              -- last four only; the rest is the buyer's job at the meetup
  imei_hash    TEXT,              -- sha256, to spot the same handset listed twice
  condition    TEXT,
  township     TEXT,
  description  TEXT,
  risk_score   INTEGER DEFAULT 0,
  risk_band    TEXT DEFAULT 'low',
  status       TEXT DEFAULT 'active',   -- active | refused | removed
  created_at   TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_imei   ON listings(imei_hash);

CREATE TABLE IF NOT EXISTS reports (
  id         TEXT PRIMARY KEY,
  listing_id TEXT NOT NULL,
  phone      TEXT,
  imei_hash  TEXT,
  reason     TEXT NOT NULL,
  detail     TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_reports_phone ON reports(phone);
