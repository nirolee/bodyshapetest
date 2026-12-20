import { OFFER, readChoices } from '../src/lib/studio/pack-options.js';
import { personalPlan } from './personal-plan.js';
import { parseNotice } from './waffo-notice.js';
import { checkoutHeaders, checkoutPath, merchantCredentials } from './waffo-checkout.js';

const h = {
  'Content-Type': 'application/json;charset=UTF-8',
  'Cache-Control': 'private, no-store, max-age=0',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow',
};
const answer = (status, state, data = {}) =>
  new Response(JSON.stringify({ state, ...data }), { status, headers: h });
const encoder = new TextEncoder();
const validKey = (v) => typeof v === 'string' && /^[a-f0-9]{64}$/.test(v);
const validId = (id, prefix) =>
  typeof id === 'string' && id.startsWith(prefix) && /^[a-zA-Z0-9_-]{5,160}$/.test(id);
export async function digest(value) {
  const bytes = await crypto.subtle.digest('SHA-256', encoder.encode(value));
  return Array.from(new Uint8Array(bytes), (x) => x.toString(16).padStart(2, '0')).join('');
}

// 商戶編號不可直接取件，也不同於訂單庫的查找值。同一組取件碼重試時沿用原編號。
async function referenceFor(shop, key) {
  return 'bst1_' + await digest(['body-order-v1', shop.mode, shop.store, shop.product, key].join('|'));
}
function checkoutHash(shop, reference) {
  return digest(['body-lookup-v1', shop.mode, shop.store, shop.product, reference].join('|'));
}
async function limitedText(req, max) {
  if (!req.body || Number(req.headers.get('Content-Length')) > max) return null;
  const reader = req.body.getReader(),
    decoder = new TextDecoder('utf-8', { fatal: true });
  let text = '',
    total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return text + decoder.decode();
      if ((total += value.byteLength) > max) {
        await reader.cancel();
        return null;
      }
      text += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  }
}
export function money(value) {
  if (!['string', 'number'].includes(typeof value)) return null;
  const m = String(value).match(/^(0|[1-9]\d{0,5})(?:\.(\d{1,2})0*)?$/);
  return m ? Number(m[1]) * 100 + Number((m[2] || '').padEnd(2, '0')) : null;
}
function storeConfig(env) {
  const store = env.BODY_STORE_ID,
    product = env.BODY_PRODUCT_ID,
    slug = env.BODY_STORE_SLUG;
  if (
    !validId(store, 'STO_') ||
    !validId(product, 'PROD_') ||
    typeof slug !== 'string' ||
    !/^[a-z0-9-]{3,96}$/.test(slug) ||
    !env.BODY_ORDERS
  )
    return null;
  return {
    store,
    product,
    slug,
    db: env.BODY_ORDERS,
    mode: env.BODY_ENVIRONMENT,
    enabled: env.BODY_CHECKOUT === 'enabled',
  };
}
export function allowedCashier(url, slug, session) {
  if (!validId(session, 'cs_')) return false;
  return (
    url === 'https://pancake.waffo.ai/store/' + slug + '/checkout/' + session ||
    url === 'https://checkout.waffo.ai/' + slug + '/checkout/' + session
  );
}
export async function startCashier(shop, site, key, lang, http = fetch) {
  // 回跳只攜帶本機查找用的短尾碼。完整取件碼、照片和穿搭選項都不提供給收銀商。
  const suffix = (lang === 'zh' ? '/zh' : '') + '/style-pack/#return=' + key.slice(-12);
  const reference = await referenceFor(shop, key);
  const body = JSON.stringify({
    productId: shop.product,
    currency: OFFER.currency,
    language: lang === 'zh' ? 'zh-Hant-TW' : 'en',
    allowPromotionCodes: false,
    successUrl: site + suffix,
    orderMerchantExternalId: reference,
    metadata: { bodyReference: reference },
  });
  // 公開店名建單會忽略商戶編號。只使用已簽名的精確請求內容，不退回匿名建單。
  const headers = await checkoutHeaders(shop.credentials, body);
  const r = await http('https://api.waffo.ai' + checkoutPath, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      ...headers,
      'X-Idempotency-Key': await digest('body-session-v1|' + reference),
    },
    // Cloudflare 的部分相容日期不支援 redirect: error。保留原回應並用下方 !ok 拒絕重新導向。
    redirect: 'manual',
    body,
    signal: AbortSignal.timeout(14000),
  });
  if (!r.ok || (r.headers.get('X-Waffo-Environment') && r.headers.get('X-Waffo-Environment') !== shop.mode))
    throw Error('cashier');
  const reply = await r.json(),
    session = reply.data;
  if (reply.errors?.length || !session || !allowedCashier(session.checkoutUrl, shop.slug, session.sessionId))
    throw Error('checkout');
  return session;
}

async function throttle(req, shop, now, action, limit) {
  const ip = req.headers.get('CF-Connecting-IP');
  if (!ip) return true;
  const period = 900000,
    window = Math.floor(now / period);
  const bucket = await digest(['bsp', action, window, ip].join('|'));
  const result = await shop.db
    .prepare(
      'INSERT INTO outfit_throttle(bucket,count,expires_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET count=count+1 WHERE count<?',
    )
    .bind(bucket, (window + 1) * period, limit)
    .run();
  return result.meta.changes === 1;
}
const orderQuery = `SELECT c.session_id,c.cashier_brand,c.expires_at,c.choices,c.language,c.opened_at,s.expired,s.order_id,
  o.paid_at,o.reversed_at,o.currency,o.paid_cents,o.product_id AS paid_product
  FROM outfit_checkout c
  LEFT JOIN outfit_session s ON s.mode=c.mode AND s.store_id=c.store_id AND s.session_id=c.session_id
  LEFT JOIN outfit_order o ON o.mode=s.mode AND o.store_id=s.store_id AND o.order_id=s.order_id
  WHERE c.access_hash=? AND c.mode=? AND c.store_id=? AND c.product_id=?`;
function getOrder(shop, hash) {
  return shop.db.prepare(orderQuery).bind(hash, shop.mode, shop.store, shop.product).first();
}
function legacyHash(shop, key) {
  return digest('pack|' + shop.mode + '|' + key);
}
function stateOf(row, shop, now) {
  if (!row) return 'missing';
  if (row.reversed_at) return 'reversed';
  if (
    row.paid_at &&
    row.paid_product === shop.product &&
    row.currency === OFFER.currency &&
    row.paid_cents >= OFFER.cents
  )
    return 'paid';
  if (row.expired || row.expires_at <= now) return 'expired';
  return 'pending';
}
async function status(shop, hash, now, language, key) {
  let row = await getOrder(shop, hash);
  if (!row) {
    // 舊版取件碼仍能查到已交付的訂單，舊摘要不作為新訂單的關聯依據。
    hash = await legacyHash(shop, key);
    row = await getOrder(shop, hash);
  }
  const state = stateOf(row, shop, now);
  if (state !== 'paid') return answer(state === 'missing' ? 404 : 200, state);
  const plan = personalPlan(JSON.parse(row.choices), language || row.language);
  // 同一筆訂單可取回多次。只在首次交付記時間，不做額外扣款或發信。
  if (!row.opened_at)
    await shop.db
      .prepare('UPDATE outfit_checkout SET opened_at=? WHERE access_hash=? AND opened_at IS NULL')
      .bind(now, hash)
      .run();
  return answer(200, 'paid', { plan });
}

async function checkout(shop, input, hash, site, now, http) {
  const options = readChoices(input.choices);
  if (!options || !['zh', 'en'].includes(input.lang)) return answer(400, 'invalid');
  const choices = JSON.stringify(options);
  const saved = await getOrder(shop, hash);
  if (saved) {
    const state = stateOf(saved, shop, now);
    if (state !== 'pending' || saved.choices !== choices || saved.language !== input.lang)
      return answer(409, state);
    if (saved.session_id) return resumeCheckout(saved, shop);
  } else {
    // 舊版已用過的取件碼只供查詢。不能因摘要格式更新再次收款，或重開未帶編號的會話。
    const previous = await getOrder(shop, await legacyHash(shop, input.key));
    if (previous) return answer(409, stateOf(previous, shop, now));
    const created = await shop.db
      .prepare(
        `INSERT OR IGNORE INTO outfit_checkout
        (access_hash,mode,store_id,product_id,choices,language,created_at,expires_at) VALUES(?,?,?,?,?,?,?,?)`,
      )
      .bind(hash, shop.mode, shop.store, shop.product, choices, input.lang, now, now + 86400000)
      .run();
    if (created.meta.changes !== 1) return answer(409, 'pending');
  }
  // 第一階段只預留取件碼。回傳結帳網址前一定先成功綁定服務商會話。
  let session;
  try {
    session = await startCashier(shop, site, input.key, input.lang, http);
  } catch {
    return answer(503, 'unavailable');
  }
  // 重試會收到相同的會話。不能把已失效的連結當成又有 24 小時的全新會話。
  const expiry = session.expiresAt == null
    ? (saved?.expires_at ?? now + 86400000)
    : Date.parse(session.expiresAt);
  if (!Number.isFinite(expiry)) return answer(503, 'unavailable');
  const recorded = await shop.db
    .prepare(
      `UPDATE outfit_checkout SET session_id=?,cashier_brand=?,expires_at=?
        WHERE access_hash=? AND session_id IS NULL AND mode=? AND store_id=? AND product_id=?`,
    )
    .bind(
      session.sessionId,
      session.checkoutUrl.startsWith('https://pancake.') ? 'pancake' : 'checkout',
      expiry,
      hash,
      shop.mode,
      shop.store,
      shop.product,
    )
    .run();
  if (recorded.meta.changes !== 1) return answer(409, 'pending');
  if (expiry <= Date.now()) return answer(409, 'expired');
  return answer(200, 'checkout', { url: session.checkoutUrl });
}

function resumeCheckout(row, shop) {
  const base =
    row.cashier_brand === 'pancake' ? 'https://pancake.waffo.ai/store/' : 'https://checkout.waffo.ai/';
  const url = base + shop.slug + '/checkout/' + row.session_id;
  return allowedCashier(url, shop.slug, row.session_id)
    ? answer(200, 'checkout', { url })
    : answer(409, 'pending');
}
function confirmedPrice(data, shop) {
  if (
    data.currency !== OFFER.currency ||
    data.orderStatus !== 'completed' ||
    (data.paymentStatus && data.paymentStatus !== 'succeeded')
  )
    return null;
  if (data.productId && data.productId !== shop.product) return null;
  if (data.productMetadata?.sku !== OFFER.key) return null;
  const paid = money(data.chargedAmount ?? data.amount);
  const subtotal = money(data.listPrice?.subtotal ?? data.subtotal);
  const tax = money(data.taxAmount ?? data.listPrice?.taxAmount ?? '0');
  const total = money(data.total ?? data.listPrice?.total ?? data.chargedAmount ?? data.amount);
  if (tax == null || paid !== OFFER.cents + tax || total !== paid) return null;
  if (subtotal == null && (data.listPrice?.subtotal != null || data.subtotal != null)) return null;
  if (subtotal != null && subtotal !== OFFER.cents) return null;
  return paid;
}

export async function applyEvent(shop, ev, now) {
  if (!ev || ev.mode !== shop.mode || ev.storeId !== shop.store) return answer(403, 'rejected');
  const type = ev.eventType,
    data = ev.data,
    id = ev.eventId;
  const supported = [
    'checkout.completed',
    'checkout.expired',
    'order.completed',
    'refund.succeeded',
    'chargeback.filed',
  ];
  if (!supported.includes(type)) return answer(200, 'ignored');
  if (!data || !validId(id, '')) return answer(400, 'invalid');
  const order = data.orderId;
  if (type !== 'checkout.expired' && !validId(order, 'ORD_')) return answer(400, 'invalid');
  const { db, mode, store } = shop;
  const identity = [mode, store, type, id];
  const unique =
    ' WHERE NOT EXISTS (SELECT 1 FROM outfit_notice WHERE mode=? AND store_id=? AND event_type=? AND event_id=?) ';
  const add = (insert, values, conflict) => db.prepare(insert + unique + conflict).bind(...values, ...identity);
  const link = (session, expired) =>
    add(
      'INSERT INTO outfit_session(mode,store_id,session_id,order_id,expired) SELECT ?,?,?,?,?',
      [mode, store, session, expired ? null : order, expired ? 1 : 0],
      `ON CONFLICT(mode,store_id,session_id) DO UPDATE SET order_id=excluded.order_id,expired=0
        WHERE outfit_session.order_id IS NULL AND excluded.order_id IS NOT NULL`,
    );
  let action, association;
  if (type.startsWith('checkout.')) {
    if (!validId(data.sessionId, 'cs_') || id !== data.sessionId) return answer(400, 'invalid');
    const expired = type === 'checkout.expired';
    if (data.status !== (expired ? 'expired' : 'completed')) return answer(400, 'invalid');
    // 只有這個商店的自家會話能和付款事件配對。無效或過期事件不覆寫已成功的關聯。
    action = link(data.sessionId, expired);
  } else if (type === 'order.completed') {
    const cents = confirmedPrice(data, shop);
    if (!cents) return answer(422, 'review');
    // Waffo 可能只發送付款通知。已驗章的商戶編號可以直接找到本站建立的會話。
    const external = data.orderMerchantExternalId;
    const copied = data.orderMetadata?.bodyReference;
    const reference = external ?? copied;
    if (reference != null) {
      if (
        typeof reference !== 'string' ||
        !/^bst1_[0-9a-f]{64}$/.test(reference) ||
        (copied != null && copied !== reference)
      )
        return answer(422, 'review');
      const row = await getOrder(shop, await checkoutHash(shop, reference));
      if (!row) return answer(422, 'review');
      if (!row.session_id) return answer(503, 'pending');
      if (row.order_id && row.order_id !== order) return answer(409, 'review');
      const assigned = await db
        .prepare('SELECT session_id FROM outfit_session WHERE mode=? AND store_id=? AND order_id=?')
        .bind(mode, store, order)
        .first();
      if (assigned && assigned.session_id !== row.session_id) return answer(409, 'review');
      association = link(row.session_id, false);
    }
    action = add(
      'INSERT INTO outfit_order(mode,store_id,order_id,product_id,paid_at,paid_cents,currency) SELECT ?,?,?,?,?,?,?',
      [mode, store, order, shop.product, now, cents, OFFER.currency],
      'ON CONFLICT(mode,store_id,order_id) DO NOTHING',
    );
  } else {
    // 撤銷先到也記錄。遲到或重放的付款成功通知不能令退款後的訂單再次開通。
    action = add(
      'INSERT INTO outfit_order(mode,store_id,order_id,reversed_at) SELECT ?,?,?,?',
      [mode, store, order, now],
      'ON CONFLICT(mode,store_id,order_id) DO UPDATE SET reversed_at=coalesce(outfit_order.reversed_at,excluded.reversed_at)',
    );
  }
  const mark = db
    .prepare(
      'INSERT OR IGNORE INTO outfit_notice(mode,store_id,event_type,event_id,received_at) VALUES(?,?,?,?,?)',
    )
    .bind(...identity, now);
  // 金額、會話配對與通知去重一起提交。缺少商戶編號的舊單仍需獨立會話通知。
  await db.batch(association ? [action, association, mark] : [action, mark]);
  return answer(200, 'received');
}

export async function styleRequest(request, env, http = fetch) {
  const url = new URL(request.url),
    path = url.pathname.replace(/\/$/, '');
  // 正式站只接受實付。測試結帳僅限本機環境，預覽域名不會接觸正式訂單。
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  const shop = storeConfig(env);
  const active =
    shop &&
    ((local && shop.mode === 'test') || (!local && url.origin === env.BODY_ORIGIN && shop.mode === 'prod'));
  if (path === '/api/style/config' && request.method === 'GET') {
    let ready = false;
    if (active && shop.enabled && await merchantCredentials(env))
      try {
        const ok = await shop.db
          .prepare(
            `SELECT 1 AS ok WHERE (SELECT count(*) FROM sqlite_master WHERE type=\'table\' AND name IN (\'outfit_checkout\',\'outfit_session\',\'outfit_order\',\'outfit_notice\',\'outfit_throttle\'))=5`,
          )
          .first();
        ready = ok?.ok === 1;
      } catch {
        /* 保留免費示範 */
      }
    return answer(200, ready ? 'ready' : 'paused', { amount: OFFER.amount, currency: OFFER.currency });
  }
  if (!active) return answer(503, 'unavailable');
  if (request.method !== 'POST') return answer(405, 'invalid');
  try {
    const now = Date.now();
    if (path === '/api/style/webhook' || path === '/api/style/webhook-test') {
      const mode = path.endsWith('-test') ? 'test' : shop.mode;
      const text = await limitedText(request, 65536);
      if (!text) return answer(400, 'invalid');
      const event = await parseNotice(text, request.headers.get('X-Waffo-Signature'), mode, now);
      // 測試通知隔離於 test 分區。正式交付查詢強制要求 prod。
      return await applyEvent({ ...shop, mode }, event, now);
    }
    if (!['/api/style/checkout', '/api/style/status', '/api/style/resume'].includes(path))
      return answer(404, 'missing');
    if (
      request.headers.get('Origin') !== url.origin ||
      !/^application\/json(?:;|$)/i.test(request.headers.get('Content-Type') || '')
    )
      return answer(403, 'invalid');
    const action = path.split('/').pop();
    const text = await limitedText(request, 1250);
    let input;
    try {
      input = JSON.parse(text);
    } catch {
      return answer(400, 'invalid');
    }
    const keys = action === 'checkout' ? ['key', 'lang', 'choices'] : ['key', 'lang'];
    if (
      !validKey(input?.key) ||
      Object.keys(input).some((k) => !keys.includes(k)) ||
      !['zh', 'en'].includes(input.lang)
    )
      return answer(400, 'invalid');
    if (!(await throttle(request, shop, now, action, action === 'checkout' ? 12 : 350)))
      return answer(429, 'limited');
    const hash = await checkoutHash(shop, await referenceFor(shop, input.key));
    if (action === 'status') return await status(shop, hash, now, input.lang, input.key);
    if (!shop.enabled) return answer(503, 'unavailable');
    shop.credentials = await merchantCredentials(env);
    if (!shop.credentials) return answer(503, 'unavailable');
    if (action === 'resume') {
      const row = await getOrder(shop, hash);
      if (!row) return answer(409, stateOf(await getOrder(shop, await legacyHash(shop, input.key)), shop, now));
      const state = stateOf(row, shop, now);
      return state === 'pending' && row.session_id ? resumeCheckout(row, shop) : answer(409, state);
    }
    // 只清理已失效的限流計數。訂單與退款的冪等記錄不因新結帳被刪除。
    await shop.db.prepare('DELETE FROM outfit_throttle WHERE expires_at < ?').bind(now).run();
    return await checkout(shop, input, hash, url.origin, now, http);
  } catch {
    return answer(503, 'unavailable');
  }
}
