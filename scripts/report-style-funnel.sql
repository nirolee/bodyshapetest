-- 只讀。Body 專屬訂單庫最近 28 天建立的正式結帳，依原始結帳語言分組。
-- 完成付款的回傳可能晚於建立時間。未開放收款或分母為零時，比例保留為 NULL。
WITH funnel AS (
  SELECT c.language,
         (c.session_id IS NOT NULL) AS ready,
         (c.opened_at IS NOT NULL) AS opened,
         (o.reversed_at IS NOT NULL) AS reversed,
         CASE WHEN o.paid_at IS NOT NULL AND o.currency = 'USD'
                   AND o.product_id = c.product_id AND o.paid_cents >= 490
              THEN 1 ELSE 0 END AS paid
    FROM outfit_checkout c
    LEFT JOIN outfit_session s ON s.mode = c.mode AND s.store_id = c.store_id
                              AND s.session_id = c.session_id
    LEFT JOIN outfit_order o ON o.mode = s.mode AND o.store_id = s.store_id
                            AND o.order_id = s.order_id
   WHERE c.mode = 'prod'
     AND c.created_at >= unixepoch('now', '-28 days') * 1000
     AND c.created_at < (unixepoch('now') + 1) * 1000
),
summary AS (
  SELECT language, count(*) AS attempts, sum(ready) AS checkouts, sum(paid) AS paid,
         sum(paid * reversed) AS reversed, sum(paid * (1 - reversed)) AS net_paid,
         sum(paid * (1 - reversed) * opened) AS first_opens
    FROM funnel GROUP BY language
)
SELECT *, net_paid - first_opens AS awaiting_pickup,
       round(100.0 * paid / nullif(checkouts, 0), 2) AS paid_pct,
       round(100.0 * first_opens / nullif(net_paid, 0), 2) AS pickup_pct
  FROM summary ORDER BY language;
