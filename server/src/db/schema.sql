-- FOCMA admin/API schema. Applied idempotently by src/db/migrate.js.

PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- admins ----
CREATE TABLE IF NOT EXISTS admins (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  email         TEXT    NOT NULL,
  name          TEXT    NOT NULL,
  phone         TEXT    NOT NULL DEFAULT '',
  password_hash TEXT    NOT NULL,          -- scrypt, never plaintext
  role          TEXT    NOT NULL DEFAULT 'ADMIN',
  is_active     INTEGER NOT NULL DEFAULT 1,
  failed_logins INTEGER NOT NULL DEFAULT 0,
  locked_until  TEXT,
  created_at    TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at    TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_admins_email ON admins(lower(email));

-- -------------------------------------------------------------- sessions ----
-- Only a hash of the session token is stored, so a database leak cannot be
-- replayed as a live session.
CREATE TABLE IF NOT EXISTS sessions (
  id           TEXT    PRIMARY KEY,
  admin_id     INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  token_hash   TEXT    NOT NULL UNIQUE,
  csrf_hash    TEXT    NOT NULL,
  ip           TEXT,
  user_agent   TEXT,
  created_at   TEXT    NOT NULL DEFAULT (datetime('now')),
  expires_at   TEXT    NOT NULL,
  revoked_at   TEXT,
  -- Bumped when the admin re-authenticates, for sensitive operations.
  reauth_at    TEXT
);
CREATE INDEX IF NOT EXISTS idx_sessions_admin ON sessions(admin_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

-- ------------------------------------------------------------- otp codes ----
CREATE TABLE IF NOT EXISTS otp_codes (
  id         TEXT    PRIMARY KEY,
  admin_id   INTEGER NOT NULL REFERENCES admins(id) ON DELETE CASCADE,
  purpose    TEXT    NOT NULL DEFAULT 'login',   -- login | reauth
  code_hash  TEXT    NOT NULL,                   -- sha256, never the digits
  attempts   INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT    NOT NULL,
  consumed_at TEXT,
  invalidated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_otp_admin ON otp_codes(admin_id, purpose);

-- -------------------------------------------------------------- products ----
-- Translatable columns come in pairs: the base column holds English and the
-- _ar column holds Arabic. An empty _ar value means the Arabic site falls back
-- to the English text, so a product never disappears from one language.
-- (The _ar columns are added by migrate.js for databases that predate them.)
CREATE TABLE IF NOT EXISTS products (
  id          TEXT    PRIMARY KEY,            -- slug, used in public URLs
  name        TEXT    NOT NULL,
  subtitle    TEXT    NOT NULL DEFAULT '',
  price       INTEGER NOT NULL,               -- minor units (piastres)
  old_price   INTEGER,
  badge       TEXT    NOT NULL DEFAULT '',
  description TEXT    NOT NULL DEFAULT '',
  details     TEXT    NOT NULL DEFAULT '[]',  -- JSON array of strings
  images      TEXT    NOT NULL DEFAULT '[]',  -- JSON array of paths
  featured    INTEGER NOT NULL DEFAULT 0,
  in_stock    INTEGER NOT NULL DEFAULT 1,
  sort_order  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at  TEXT    NOT NULL DEFAULT (datetime('now')),
  -- Soft delete: a deleted product must not corrupt historical orders.
  deleted_at  TEXT
);
CREATE INDEX IF NOT EXISTS idx_products_live ON products(deleted_at, in_stock, sort_order);

-- ---------------------------------------------------------------- orders ----
CREATE TABLE IF NOT EXISTS orders (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  code            TEXT    NOT NULL UNIQUE,   -- ORD-20260823-8F42A1
  customer_name   TEXT    NOT NULL,
  customer_phone  TEXT    NOT NULL,
  customer_email  TEXT    NOT NULL DEFAULT '',
  governorate     TEXT    NOT NULL DEFAULT '',
  address         TEXT    NOT NULL DEFAULT '',
  notes           TEXT    NOT NULL DEFAULT '',
  -- Totals are computed server-side from product rows, never trusted from the
  -- client. Stored in minor units.
  subtotal        INTEGER NOT NULL,
  total           INTEGER NOT NULL,
  currency        TEXT    NOT NULL DEFAULT 'EGP',
  status          TEXT    NOT NULL DEFAULT 'PENDING',
  payment_method  TEXT    NOT NULL DEFAULT 'COD',
  payment_status  TEXT    NOT NULL DEFAULT 'UNPAID',
  -- Anti-abuse columns. All set by the server; the client can never supply them.
  phone_normalized TEXT   NOT NULL DEFAULT '',   -- digits only, for limit counting
  cart_hash       TEXT    NOT NULL DEFAULT '',   -- duplicate-submission detection
  idempotency_key TEXT,                          -- unique per accepted submission
  client_ip       TEXT,
  security_state  TEXT    NOT NULL DEFAULT 'NORMAL',  -- NORMAL | SUSPICIOUS | BLOCKED
  security_notes  TEXT    NOT NULL DEFAULT '[]',      -- JSON array of reason codes
  created_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  updated_at      TEXT    NOT NULL DEFAULT (datetime('now')),
  deleted_at      TEXT
);
CREATE INDEX IF NOT EXISTS idx_orders_status  ON orders(status, created_at);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at);
CREATE INDEX IF NOT EXISTS idx_orders_phone   ON orders(customer_phone);
-- Indexes that depend on the anti-abuse columns live in migrate.js (LATE_INDEXES),
-- because those columns are added by ALTER TABLE on databases that already exist.

-- ------------------------------------------------------------ abuse marks ----
-- Short-lived record of suspicious behaviour per client key (ip or phone), used
-- to escalate restrictions on repeat offenders and expire them again.
CREATE TABLE IF NOT EXISTS abuse_strikes (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  subject    TEXT NOT NULL,          -- "ip:1.2.3.4" or "phone:2010..."
  reason     TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_strikes_subject ON abuse_strikes(subject, created_at);

-- ----------------------------------------------------------- order items ----
-- Name and unit price are copied in, so the order stays accurate even if the
-- product is later renamed, repriced or deleted.
CREATE TABLE IF NOT EXISTS order_items (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id     INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id   TEXT    REFERENCES products(id) ON DELETE SET NULL,
  product_name TEXT    NOT NULL,
  unit_price   INTEGER NOT NULL,
  quantity     INTEGER NOT NULL CHECK (quantity > 0 AND quantity <= 99),
  line_total   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_items_order ON order_items(order_id);

-- --------------------------------------------------------- site settings ----
-- Editable storefront content (the home hero, and anything similar later).
-- One row per key, value is JSON so a section can gain fields without a
-- migration.
CREATE TABLE IF NOT EXISTS site_settings (
  key        TEXT PRIMARY KEY,
  value      TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by INTEGER REFERENCES admins(id) ON DELETE SET NULL
);

-- ------------------------------------------------------------- audit log ----
CREATE TABLE IF NOT EXISTS audit_log (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  action      TEXT    NOT NULL,
  admin_id    INTEGER REFERENCES admins(id) ON DELETE SET NULL,
  resource    TEXT,
  resource_id TEXT,
  detail      TEXT,          -- JSON; never secrets, passwords or OTP values
  ip          TEXT,
  user_agent  TEXT,
  created_at  TEXT    NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_log(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_action  ON audit_log(action, created_at);
