import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mensLook } from '../src/lib/studio/mens-looks.js';
import { MALE } from '../src/lib/shapes.js';
import { samplePack, readChoices } from '../src/lib/studio/pack-options.js';
import { studioEvent } from '../src/lib/studio/events.js';

test('五種男性體型的兩種語言都只傳穿搭選項，照片與衣物搭配一一對應', () => {
  const presets = new Set();
  const examples = new Set();
  for (const shape of Object.keys(MALE)) {
    const en = mensLook(shape, false);
    const zh = mensLook(shape, true);
    assert.equal(zh.image, en.image);
    assert.equal(zh.photo, en.photo);
    assert.notEqual(en.image, en.photo);
    const example = readFileSync(new URL('../public' + en.photo, import.meta.url));
    assert.equal(example.toString('ascii', 8, 12), 'WEBP');
    assert.ok(example.length < 120000);
    examples.add(en.photo);
    assert.equal(zh.pack, '/zh' + en.pack);
    assert.equal(zh.studio, '/zh' + en.studio);
    const jpg = readFileSync(new URL('../public' + en.image, import.meta.url));
    assert.equal(jpg.toString('ascii', 8, 12), 'WEBP');
    const [piece, aim, top] = en.pack.split('#choose=')[1].split('.');
    assert.equal(top, 'shirt');
    assert.equal(piece, ['denim', 'wide', 'chinos'][en.piece]);
    assert.equal(aim, ['waist', 'back', 'loose'][en.aim]);
    assert.ok(readChoices({ ...samplePack, piece, aim, top, tone: 'cream' }));
    assert.equal(en.studio, '/men/#shirt=' + piece + '.' + aim);
    assert.ok(!en.pack.includes(shape));
    presets.add(en.pack);
  }
  assert.equal(presets.size, 5);
  assert.equal(examples.size, 5);
  for (const bad of ['constructor', '__proto__', 'unknown']) assert.throws(() => mensLook(bad, true));
});

test('男裝事件只回報步驟和語言，取件頁保留私密模式', () => {
  const events = [];
  globalThis.document = { documentElement: { lang: 'zh-Hant' } };
  globalThis.window = { gtag: (...v) => events.push(v) };
  try {
    for (const event of [
      'style_photo_measure',
      'style_compare_photo',
      'mens_look_result',
      'mens_look_switch',
      'mens_pack_preview',
      'mens_pack_view',
    ]) {
      studioEvent(event, { photo: 'private', chest: 99, shape: 'oval' });
      assert.deepEqual(events.at(-1), ['event', event, { studio_version: 'style_1', language: 'zh' }]);
    }
    studioEvent('purchase');
    assert.equal(events.length, 6);
    assert.match(
      readFileSync(new URL('../src/components/StylePack.astro', import.meta.url), 'utf8'),
      /<BaseLayout[^>]+privateDelivery/,
    );
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
});
