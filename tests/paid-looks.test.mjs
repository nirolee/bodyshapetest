import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { personalPlan } from '../server/personal-plan.js';
import { parseNotice } from '../server/waffo-notice.js';
import { styleRequest, applyEvent, money, allowedCashier } from '../server/paid-api.js';
import { packOptions, readChoices, samplePack, nearestShade, OFFER } from '../src/lib/studio/pack-options.js';
import { renderPlan } from '../src/lib/studio/pack-board.js';

const sql = readFileSync(new URL('../migrations/0001_personal_looks.sql', import.meta.url), 'utf8');
function makeDb() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(sql);
  sqlite.exec(sql);
  return {
    sqlite,
    prepare(query) {
      return {
        bind(...values) {
          return {
            first: () => sqlite.prepare(query).get(...values),
            run: () => ({ meta: sqlite.prepare(query).run(...values) }),
          };
        },
        first: () => sqlite.prepare(query).get(),
      };
    },
    async batch(stmts) {
      sqlite.exec('BEGIN');
      try {
        const r = stmts.map((s) => s.run());
        sqlite.exec('COMMIT');
        return r;
      } catch (e) {
        sqlite.exec('ROLLBACK');
        throw e;
      }
    },
  };
}
const site = 'https://body.example',
  session = 'cs_test-sample-001',
  order = 'ORD_sample01';
const key = 'ce'.repeat(32),
  buyer = { key, lang: 'zh', choices: samplePack },
  probe = { key, lang: 'zh' };
const orderData = {
  orderId: order,
  orderStatus: 'completed',
  currency: 'USD',
  paymentStatus: 'succeeded',
  chargedAmount: '5.39',
  listPrice: { subtotal: '4.90' },
  taxAmount: '0.49',
  total: '5.39',
  productMetadata: { sku: OFFER.key },
  buyerEmail: 'sample@example.invalid',
};
function harness() {
  const db = makeDb();
  const shop = { store: 'STO_onlythisstore', product: 'PROD_outfit', slug: 'store-demo', db, mode: 'prod' };
  const env = {
    BODY_STORE_ID: shop.store,
    BODY_PRODUCT_ID: shop.product,
    BODY_STORE_SLUG: shop.slug,
    BODY_ENVIRONMENT: shop.mode,
    BODY_ORIGIN: site,
    BODY_CHECKOUT: 'enabled',
    BODY_ORDERS: db,
  };
  const calls = [];
  const cashier = 'https://pancake.waffo.ai/store/' + shop.slug + '/checkout/' + session;
  const fake = async (url, init) => {
    calls.push({ url, init });
    return Response.json({
      data: {
        checkoutUrl: cashier,
        sessionId: session,
        expiresAt: new Date(Date.now() + 3600000).toISOString(),
      },
    });
  };
  async function api(path, input, http = fake, extra = {}) {
    const r = await styleRequest(
      new Request(site + '/api/style/' + path, {
        method: input ? 'POST' : 'GET',
        headers: {
          Origin: site,
          'Content-Type': 'application/json',
          'CF-Connecting-IP': '192.0.2.19',
          ...extra,
        },
        body: input ? JSON.stringify(input) : undefined,
      }),
      env,
      http,
    );
    assert.match(r.headers.get('cache-control'), /no-store/);
    return { code: r.status, ...(await r.json()) };
  }
  function notice(type, data, extra = {}) {
    const eventId = type.startsWith('checkout.') ? session : 'PAY_synthetic1';
    return applyEvent(
      shop,
      { eventType: type, eventId, mode: shop.mode, storeId: shop.store, data, ...extra },
      Date.now(),
    );
  }
  const paid = () => notice('order.completed', orderData);
  const completed = () =>
    notice('checkout.completed', { sessionId: session, status: 'completed', orderId: order });
  const reversed = () => notice('refund.succeeded', { orderId: order }, { eventId: 'REF_synthetic' });
  return { api, notice, paid, completed, reversed, calls, env, shop, db, cashier };
}
test('穿搭選項固定且有效，三套方案逐一遵守可用鞋款和外套設定', () => {
  const all = Object.keys(packOptions).reduce(
    (acc, k) => acc.flatMap((p) => packOptions[k].map(([id]) => ({ ...p, [k]: id }))),
    [{}],
  );
  for (const choices of all)
    for (const lang of ['en', 'zh']) {
      const color = personalPlan(choices, lang);
      assert.equal(color.plans.length, 3);
      assert.equal(color.plans[0].kind, choices.piece);
      assert.equal(new Set(color.plans.map((p) => p.kind)).size, 3);
      assert.equal(color.plans[0].coat, choices.layer === 'jacket');
      for (const row of color.plans) {
        if (choices.shoes !== 'both') assert.equal(row.casual, choices.shoes === 'sneakers');
        assert.equal(row.colors.length, 3);
        assert.equal(row.steps.length, 4);
        assert.ok(row.fit && row.swap && row.why);
        assert.doesNotMatch(JSON.stringify(row), /undefined|\[object/);
      }
    }
  assert.equal(all.length, 2592);
  assert.equal(readChoices({ ...samplePack, x: 0 }), null);
  assert.equal(readChoices({ ...samplePack, tone: '<svg>' }), null);
  const plan = personalPlan(samplePack, 'zh');
  plan.plans[0].headline = '<script>bad()</script>';
  const markup = renderPlan(plan);
  assert.doesNotMatch(markup, /<script>|undefined/);
  assert.equal(markup.match(/<article/g).length, 3);
  assert.equal(nearestShade(new Uint8Array(64)), null);
  assert.equal(nearestShade(Uint8Array.from(Array(9).fill([32, 98, 84, 255]).flat())), 'forest');
});
test('價格、結帳網域及會話網址採取嚴格比對', () => {
  assert.equal(money(OFFER.amount), 490);
  assert.equal(money(4.9), 490);
  for (const value of ['-4.90', false, '490 USD', '1e3', null, {}, '4.901', ' 4.90', '4.9.0'])
    assert.equal(money(value), null);
  const good = 'https://pancake.waffo.ai/store/shop/checkout/' + session;
  assert.ok(allowedCashier(good, 'shop', session));
  for (const u of [
    good + '?x=1',
    good + '#',
    good.replace('shop', 'other'),
    good.replace('.ai/', '.ai.evil/'),
    good.replace('https', 'http'),
  ])
    assert.ok(!allowedCashier(u, 'shop', session));
});
test('資料庫沒有設定或商店未啟用時，不允許付款。舊單仍能取回', async () => {
  const h = harness();
  assert.equal((await h.api('config')).state, 'ready');
  await h.api('checkout', buyer);
  await h.completed();
  await h.paid();
  h.env.BODY_CHECKOUT = 'off';
  assert.equal((await h.api('config')).state, 'paused');
  assert.equal((await h.api('checkout', buyer)).code, 503);
  assert.equal((await h.api('status', probe)).state, 'paid');
  h.env.BODY_ORDERS = null;
  assert.equal((await h.api('config')).state, 'paused');
  assert.equal((await h.api('checkout', buyer)).code, 503);
  assert.equal(h.calls.length, 1);
});
test('僅伺服器決定商品、價格與返回地址，擋掉外域或使用者加價改價及自稱付款', async () => {
  const h = harness();
  for (const input of [
    { ...buyer, amount: '0.10' },
    { ...buyer, lang: 'fr' },
    { ...buyer, productId: 'another' },
    { ...buyer, choices: { ...samplePack, photo: 'data:' } },
    { ...buyer, key: 'x' },
  ])
    assert.equal((await h.api('checkout', input)).code, 400);
  assert.equal((await h.api('checkout', buyer, undefined, { Origin: 'https://other.example' })).code, 403);
  assert.equal((await h.api('status', { ...probe, paid: true })).code, 400);
  assert.equal((await h.api('status', probe)).code, 404);
  assert.equal(h.calls.length, 0);
  const receipt = await h.api('checkout', buyer);
  assert.equal(receipt.url, h.cashier);
  const { init, url } = h.calls[0];
  assert.equal(url, 'https://api.waffo.ai/v1/actions/checkout/create-session');
  assert.equal(init.headers['X-Environment'], 'prod');
  assert.equal(init.redirect, 'manual');
  assert.equal(JSON.stringify(init).includes(key), false);
  assert.equal(init.headers['X-Store-Slug'], h.shop.slug);
  assert.deepEqual(JSON.parse(init.body), {
    productId: h.shop.product,
    currency: 'USD',
    language: 'zh-Hant-TW',
    successUrl: site + '/zh/style-pack/#return=' + key.slice(-12),
    allowPromotionCodes: false,
  });
  assert.equal((await h.api('checkout', buyer)).url, h.cashier);
  assert.equal((await h.api('resume', probe)).url, h.cashier);
  assert.equal(h.calls.length, 1);
  const data = JSON.stringify(h.db.sqlite.prepare('select * from outfit_checkout').all());
  assert.ok(!data.includes(key) && !data.includes('192.0.2.19'));
  assert.equal((await h.api('status', probe)).state, 'pending');
});
for (const first of ['paid', 'completed']) {
  test('付款事件與會話先後送達及重送只交付一次，先到 ' + first, async () => {
    const h = harness();
    await h.api('checkout', buyer);
    assert.equal((await h[first]()).status, 200);
    assert.equal((await h.api('status', probe)).state, 'pending');
    await h[first === 'paid' ? 'completed' : 'paid']();
    await h.completed();
    await h.paid();
    const a = await h.api('status', probe);
    assert.equal(a.state, 'paid');
    assert.equal(a.plan.plans.length, 3);
    assert.equal((await h.api('status', { ...probe, lang: 'en' })).plan.lang, 'en');
    assert.equal((await h.api('checkout', buyer)).state, 'paid');
    assert.equal((await h.api('resume', probe)).state, 'paid');
    assert.equal(h.db.sqlite.prepare('select count(*) n from outfit_notice').get().n, 2);
    assert.equal(h.db.sqlite.prepare('select count(opened_at) n from outfit_checkout').get().n, 1);
    assert.ok(!JSON.stringify(a).includes('sample@example'));
    await h.reversed();
    await h.completed();
    await h.paid();
    assert.equal((await h.api('status', probe)).state, 'reversed');
  });
}
test('錯誤來源、金額、稅金、商品或未付清的通知不能開通', async () => {
  const h = harness();
  await h.api('checkout', buyer);
  await h.completed();
  for (const patch of [
    { currency: 'EUR' },
    { chargedAmount: '4.90' },
    { subtotal: '4.90', total: '4.80' },
    { taxAmount: '0.48' },
    { taxAmount: 'x' },
    { orderStatus: 'pending' },
    { paymentStatus: 'failed' },
    { productMetadata: { sku: 'other' } },
    { productId: 'PROD_unknown' },
    { listPrice: { subtotal: '4.89' } },
  ]) {
    assert.equal((await h.notice('order.completed', { ...orderData, ...patch })).status, 422);
  }
  for (const patch of [{ storeId: 'STO_unknown' }, { mode: 'test' }])
    assert.equal((await h.notice('order.completed', orderData, patch)).status, 403);
  assert.equal((await h.api('status', probe)).state, 'pending');
  assert.equal((await h.api('webhook', { ...orderData })).code, 403);
  assert.equal((await h.api('webhook-test', { ...orderData })).code, 403);
  const zeroTax = {
    ...orderData,
    taxAmount: '0.00',
    total: '4.90',
    chargedAmount: '4.90',
    productId: h.shop.product,
  };
  await h.notice('order.completed', zeroTax);
  assert.equal((await h.api('status', probe)).state, 'paid');
});
test('不同會話或訂單不得混用。拒付和先到的退款持續有效', async () => {
  for (const type of ['chargeback.filed', 'refund.succeeded']) {
    const h = harness();
    await h.api('checkout', buyer);
    await h.notice(type, { orderId: order });
    await h.paid();
    await h.notice(
      'checkout.completed',
      { sessionId: 'cs_unrelated', orderId: order, status: 'completed' },
      { eventId: 'cs_unrelated' },
    );
    assert.equal((await h.api('status', probe)).state, 'pending');
    await h.completed().then(
      () => assert.fail('同筆訂單不能綁兩個會話'),
      (e) => assert.match(e.message, /UNIQUE/),
    );
    assert.equal((await h.api('status', probe)).state, 'pending');
    const f = harness();
    await f.api('checkout', buyer);
    await f.notice(type, { orderId: order });
    await f.paid();
    await f.completed();
    assert.equal((await f.api('status', probe)).state, 'reversed');
    assert.equal((await f.api('status', { ...probe, key: 'af'.repeat(32) })).state, 'missing');
  }
});
test('過期通知關閉未付會話，已付訂單優先。未選定的返回網域不能結帳', async () => {
  const h = harness();
  await h.api('checkout', buyer);
  const expire = () => h.notice('checkout.expired', { sessionId: session, status: 'expired' });
  await expire();
  assert.equal((await h.api('resume', probe)).state, 'expired');
  await h.completed();
  await h.paid();
  await expire();
  assert.equal((await h.api('status', probe)).state, 'paid');
  h.env.BODY_ORIGIN = 'https://unrelated.example';
  assert.equal((await h.api('config')).state, 'paused');
  assert.equal((await h.api('checkout', buyer)).code, 503);
  h.env.BODY_ORIGIN = site;
  h.env.BODY_ENVIRONMENT = 'test';
  assert.equal((await h.api('status', probe)).code, 503);
});
test('防重送及限流，收銀建立中斷後可以用相同取件碼重試', async () => {
  const h = harness();
  assert.equal(
    (
      await h.api('checkout', buyer, async () => {
        throw Error('offline');
      })
    ).code,
    503,
  );
  assert.equal(
    (
      await h.api('checkout', buyer, async () =>
        Response.json({ data: { sessionId: session, checkoutUrl: h.cashier + '?a=b' } }),
      )
    ).code,
    503,
  );
  assert.equal((await h.api('checkout', buyer)).state, 'checkout');
  assert.equal(
    (
      await h.api('checkout', {
        ...buyer,
        choices: { ...samplePack, top: 'tee' === samplePack.top ? 'shirt' : 'tee' },
      })
    ).code,
    409,
  );
  for (let i = 4; i < 12; i++) assert.equal((await h.api('checkout', buyer)).state, 'checkout');
  assert.equal((await h.api('checkout', buyer)).code, 429);
  assert.equal(h.calls.length, 1);
  assert.equal(h.db.sqlite.prepare('select count(*) n from outfit_checkout').get().n, 1);
});
test('通知只認相同環境、時效內、內容完全一致的簽章', async () => {
  const algo = {
    name: 'RSASSA-PKCS1-v1_5',
    modulusLength: 2048,
    publicExponent: new Uint8Array([1, 0, 1]),
    hash: 'SHA-256',
  };
  const keyPair = await crypto.subtle.generateKey(algo, false, ['sign', 'verify']);
  const t = Date.now(),
    msg = JSON.stringify({ eventType: 'order.completed', mode: 'test', data: orderData });
  const bytes = await crypto.subtle.sign(
    algo.name,
    keyPair.privateKey,
    new TextEncoder().encode(t + '.' + msg),
  );
  const head = 't=' + t + ',v1=' + Buffer.from(bytes).toString('base64');
  const check = (body = msg, sig = head, mode = 'test', now = t) =>
    parseNotice(body, sig, mode, now, async () => keyPair.publicKey);
  assert.deepEqual(await check(), JSON.parse(msg));
  assert.equal(await check(msg + ' '), null);
  assert.equal(await check(msg, head, 'prod'), null);
  assert.equal(await check(msg, head, 'test', t + 300001), null);
  assert.equal(await check(msg, head + ',t=' + t), null);
  assert.equal(await check(msg, head + ',v1=invalid'), null);
  assert.equal(await parseNotice(msg, head, 'test', t), null);
});
test('收銀回應若要轉往其他站點就停止，所有會話都未綁定', async () => {
  const h = harness();
  const result = await h.api('checkout', buyer, async () => Response.redirect('https://other.example'));
  assert.equal(result.state, 'unavailable');
  assert.equal(h.db.sqlite.prepare('select count(session_id) n from outfit_checkout').get().n, 0);
});
