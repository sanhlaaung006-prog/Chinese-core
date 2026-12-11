-- PhoneSwap schema. Idempotent: safe to run on every deploy.
-- Works on D1 (production) and SQLite (local). No SQLite-only syntax that D1
-- rejects, and no Postgres-isms.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS sellers (
  id            TEXT PRIMARY KEY,
  display_name  TEXT NOT NULL,
  created_at    TEXT NOT NULL,
  -- phone_hash, never the number. A marketplace breach should not hand out
  -- a list of phone numbers to be SIM-swapped.
  phone_hash    TEXT UNIQUE,
  trust_level   INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS listings (
  id            TEXT PRIMARY KEY,
  seller_id     TEXT REFERENCES sellers(id),
  model         TEXT NOT NULL,
  storage       TEXT NOT NULL DEFAULT '',
  grade         TEXT NOT NULL DEFAULT 'B' CHECK (grade IN ('A','B','C')),
  price_mmk     INTEGER NOT NULL,
  -- The full IMEI never lands in this table. Last four for a human, hash for a
  -- duplicate check. Both are needed; neither is the raw serial.
  imei_last4    TEXT,
  imei_hash     TEXT,
  township      TEXT NOT NULL DEFAULT '',
  description   TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'draft'
                CHECK (status IN ('draft','held','inspection','listed','reserved','sold','rejected')),
  rule_codes    TEXT NOT NULL DEFAULT '',       -- comma separated, for the hold queue
  challenge_code TEXT,
  challenge_expires_at TEXT,
  created_at    TEXT NOT NULL
);

-- One handset, one listing that a buyer can actually see. The duplicate-IMEI
-- rule at the storage layer, so a race between two requests cannot slip a second
-- listing past the gate.
--
-- Deliberately excludes `held`: a held duplicate is exactly what the ops queue
-- exists to show. Excluding it too would also let a scammer pre-register an IMEI
-- as `held` and lock the real owner out of listing their own phone.
CREATE UNIQUE INDEX IF NOT EXISTS idx_listings_imei_visible
  ON listings(imei_hash)
  WHERE imei_hash IS NOT NULL AND imei_hash <> ''
    AND status IN ('inspection','listed','reserved','sold');

-- The duplicate check itself is a query over every status, so it needs an index
-- that a partial unique constraint cannot provide.
CREATE INDEX IF NOT EXISTS idx_listings_imei_all ON listings(imei_hash);

CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_listings_seller ON listings(seller_id);

CREATE TABLE IF NOT EXISTS inspections (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  -- every check stores 'ok' | 'fail' | 'unknown' | 'na'. A missing row is not a pass.
  battery_yield INTEGER,          -- battery health percentage, 0-100
  display       TEXT NOT NULL DEFAULT 'unknown',
  biometrics    TEXT NOT NULL DEFAULT 'unknown',
  cameras       TEXT NOT NULL DEFAULT 'unknown',
  mic_speaker   TEXT NOT NULL DEFAULT 'unknown',
  sim_esim      TEXT NOT NULL DEFAULT 'unknown',
  icloud_frp    TEXT NOT NULL DEFAULT 'unknown',
  imei_match    TEXT NOT NULL DEFAULT 'unknown',
  icloud_lock   INTEGER NOT NULL DEFAULT 0,
  inspector_id  TEXT,
  notes         TEXT NOT NULL DEFAULT '',
  score         INTEGER NOT NULL DEFAULT 0,
  complete      INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inspections_listing ON inspections(listing_id);

CREATE TABLE IF NOT EXISTS holds (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT NOT NULL REFERENCES listings(id) ON DELETE CASCADE,
  rule_code     TEXT NOT NULL,
  action        TEXT NOT NULL DEFAULT 'hold',
  evidence_json TEXT NOT NULL DEFAULT '{}',
  resolved_by   TEXT,
  resolution    TEXT CHECK (resolution IN ('approve_to_inspection','keep_held',NULL)),
  created_at    TEXT NOT NULL,
  resolved_at   TEXT
);

CREATE INDEX IF NOT EXISTS idx_holds_open ON holds(resolution, created_at DESC);

CREATE TABLE IF NOT EXISTS reports (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT REFERENCES listings(id) ON DELETE SET NULL,
  seller_phone_hash TEXT,
  reason        TEXT NOT NULL,
  detail        TEXT NOT NULL DEFAULT '',
  created_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_reports_phone ON reports(seller_phone_hash);

CREATE TABLE IF NOT EXISTS orders (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT NOT NULL REFERENCES listings(id),
  buyer_ref     TEXT NOT NULL,
  total_mmk     INTEGER NOT NULL,
  delivery_fee_mmk INTEGER NOT NULL DEFAULT 0,
  township      TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'reserved'
                CHECK (status IN ('reserved','paid','handed_over','cancelled','disputed')),
  created_at    TEXT NOT NULL
);

-- The payment ledger. The only source of truth for "did this order get paid".
-- provider + ref_id is unique across the whole table: a reference cannot be
-- spent twice, which is what stops a copy-pasted receipt buying two phones.
CREATE TABLE IF NOT EXISTS payments (
  id            TEXT PRIMARY KEY,
  order_id      TEXT NOT NULL REFERENCES orders(id),
  provider      TEXT NOT NULL,
  ref_id        TEXT NOT NULL,
  amount_mmk    INTEGER NOT NULL CHECK (amount_mmk > 0),
  sender        TEXT NOT NULL,
  received_at   TEXT NOT NULL,
  verified_by   TEXT,
  created_at    TEXT NOT NULL,
  UNIQUE (provider, ref_id)
);

CREATE INDEX IF NOT EXISTS idx_payments_order ON payments(order_id);

CREATE TABLE IF NOT EXISTS bookings (
  id            TEXT PRIMARY KEY,
  listing_id    TEXT NOT NULL REFERENCES listings(id),
  slot_id       TEXT NOT NULL,
  contact_hash  TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'booked' CHECK (status IN ('booked','done','no_show','cancelled')),
  created_at    TEXT NOT NULL,
  -- one contact, one slot. The idempotency key is separate and lives in the
  -- route; this stops double booking by the same person with a new key.
  UNIQUE (slot_id, contact_hash)
);

CREATE TABLE IF NOT EXISTS escalations (
  id            TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  reason        TEXT NOT NULL,        -- dispute | refund | icloud_lock | paid_claim | other
  detail        TEXT NOT NULL DEFAULT '',
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open','closed')),
  created_at    TEXT NOT NULL
);

-- Writes are idempotent by contract. Replaying a key returns the first result
-- instead of booking twice or reporting twice.
CREATE TABLE IF NOT EXISTS idempotency (
  key           TEXT PRIMARY KEY,
  result_json   TEXT NOT NULL,
  created_at    TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS deliveries (
  id            TEXT PRIMARY KEY,
  township      TEXT NOT NULL,
  fee_mmk       INTEGER NOT NULL,
  days          TEXT NOT NULL,
  updated_at    TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deliveries_township ON deliveries(township);
