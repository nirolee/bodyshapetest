import test from 'node:test';
import assert from 'node:assert/strict';
import { basics, buildLookbook } from '../src/lib/studio/outfits.js';
import { fashion } from '../src/lib/studio/figure.js';
import { offlineBook } from '../src/lib/studio/lookbook.js';

test('雙語男女裝、單品、三種穿法及所有衣櫥組合都有三套可行搭配', () => {
  let cases = 0;
  for (let zh of [false, true])
    for (let mens of [false, true])
      for (let piece = 0; piece < 3; piece++)
        for (let aim = 0; aim < 3; aim++)
          for (let i = 0; i < 32; i++) {
            const owned = new Set(basics.filter((_, j) => i & (1 << j)));
            const { bottom, context, looks, checks, noBuy } = buildLookbook(
              { zh, mens, piece, aim, fabric: i % 2 ? '#bbbccc' : null },
              owned,
            );
            assert.ok(bottom && context && noBuy);
            assert.equal(checks.length, 3);
            assert.equal(new Set(looks.map((l) => l.time)).size, 3);
            const art = new Set();
            for (const look of looks) {
              assert.ok(look.steps && look.name && look.swap && look.wear.length >= 2);
              if (aim === 2) assert.ok(['fold', 'open'].includes(look.how));
              if (!owned.has('tee')) assert.ok(look.opts.top !== 'tee' && look.how !== 'open');
              if (!owned.has('coat')) assert.notEqual(look.opts.coat, 'jacket');
              if (!owned.has('scarf')) assert.notEqual(look.opts.coat, 'scarf');
              if (!owned.has('knit')) assert.notEqual(look.opts.top, 'knit');
              if (!owned.has('flat')) assert.notEqual(look.opts.shoe, 'flat');
              for (const [j, re] of [
                /白色短袖|white tee/i,
                /外套|blazer/i,
                /針織|knit/i,
                /絲巾|scarf/i,
                /平底鞋|flats/i,
              ].entries()) {
                if (!owned.has(basics[j])) assert.doesNotMatch(look.wear.join(' '), re);
              }
              art.add(fashion(piece, look.how, { ...look.opts, mens }));
            }
            assert.equal(art.size, 3);
            cases++;
          }
  assert.equal(cases, 1152);
});
test('下載的穿搭卡沒有執行碼、外部資源或照片位置', () => {
  const card = offlineBook({
    zh: true,
    title: '</title><script>alert(1)</script>',
    summary: '<img>',
    cards: '<article>牛仔褲</article>',
    checks: '坐下',
  });
  assert.match(card, /default-src 'none'/);
  assert.doesNotMatch(card, /<script|<img|https?:|blob:|data:|<form/i);
  assert.match(card, /牛仔褲/);
});
