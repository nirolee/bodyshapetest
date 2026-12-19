-- BodyShapeTest 專用。只記錄隨機取件碼摘要、選項代號、驗證所需的支付識別碼與金額。
-- 同一會話只綁一張訂單。收銀與訂單事件可先後抵達，退款終態不可被遲到的成功事件覆蓋。
CREATE TABLE IF NOT EXISTS outfit_checkout (
  access_hash TEXT PRIMARY KEY NOT NULL,
  mode TEXT NOT NULL CHECK (mode IN ('prod','test')),
  store_id TEXT NOT NULL,
  product_id TEXT NOT NULL,
  choices TEXT NOT NULL,
  language TEXT NOT NULL CHECK (language IN ('en','zh')),
  session_id TEXT,
  cashier_brand TEXT,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  opened_at INTEGER,
  UNIQUE (mode,store_id,session_id)
);
CREATE INDEX IF NOT EXISTS outfit_checkout_expiry ON outfit_checkout(expires_at);
CREATE TABLE IF NOT EXISTS outfit_session (
  mode TEXT NOT NULL,
  store_id TEXT NOT NULL,
  session_id TEXT NOT NULL,
  order_id TEXT,
  expired INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY(mode,store_id,session_id),
  UNIQUE(mode,store_id,order_id)
);
CREATE TABLE IF NOT EXISTS outfit_order (
  mode TEXT NOT NULL,
  store_id TEXT NOT NULL,
  order_id TEXT NOT NULL,
  product_id TEXT,
  paid_at INTEGER,
  paid_cents INTEGER,
  currency TEXT,
  reversed_at INTEGER,
  PRIMARY KEY(mode,store_id,order_id)
);
CREATE TABLE IF NOT EXISTS outfit_notice (
  mode TEXT NOT NULL,
  store_id TEXT NOT NULL,
  event_type TEXT NOT NULL,
  event_id TEXT NOT NULL,
  received_at INTEGER NOT NULL,
  PRIMARY KEY(mode,store_id,event_type,event_id)
);
CREATE TABLE IF NOT EXISTS outfit_throttle (
  bucket TEXT PRIMARY KEY NOT NULL,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS outfit_throttle_expiry ON outfit_throttle(expires_at);
