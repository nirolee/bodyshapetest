import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mensLook } from '../src/lib/studio/mens-looks.js';
import { MALE } from '../src/lib/shapes.js';
import { samplePack, readChoices } from '../src/lib/studio/pack-options.js';
import { studioEvent } from '../src/lib/studio/events.js';
import { observeOffer } from '../src/lib/studio/lookbook.js';

test('樣卡至少一半連續可見一秒才算曝光，切換示範或分頁中斷計時', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const target = { ownerDocument: doc, getClientRects: () => [1] };
  const events = [];
  let show;
  class Observer {
    constructor(fn) {
      show = (ratio) => fn([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
    }
    observe(node) { assert.equal(node, target); }
    disconnect() {}
  }
  globalThis.document = doc;
  globalThis.IntersectionObserver = Observer;
  globalThis.window = { IntersectionObserver: Observer };
  try {
    const observe = () => observeOffer(target, 'mens_sample_view', (name) => events.push(name));
    const stop = observe();
    show(0.49);
    t.mock.timers.tick(1500);
    show(0.8);
    t.mock.timers.tick(900);
    stop();
    t.mock.timers.tick(200);
    observe();
    show(0.5);
    t.mock.timers.tick(700);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    t.mock.timers.tick(1400);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    t.mock.timers.tick(999);
    assert.deepEqual(events, []);
    t.mock.timers.tick(1);
    show(1);
    t.mock.timers.tick(1500);
    assert.deepEqual(events, ['mens_sample_view']);
  } finally {
    delete globalThis.IntersectionObserver;
    delete globalThis.document;
    delete globalThis.window;
  }
});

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
      'mens_sample_open',
      'mens_sample_view',
      'mens_sample_continue',
      'mens_result_sample_open',
      'mens_result_pack_view',
      'mens_result_pack_open',
    ]) {
      studioEvent(event, { photo: 'private', chest: 99, shape: 'oval' });
      assert.deepEqual(events.at(-1), ['event', event, { studio_version: 'style_1', language: 'zh' }]);
    }
    studioEvent('purchase');
    assert.equal(events.length, 12);
    assert.match(
      readFileSync(new URL('../src/components/StylePack.astro', import.meta.url), 'utf8'),
      /<BaseLayout[^>]+privateDelivery/,
    );
  } finally {
    delete globalThis.document;
    delete globalThis.window;
  }
});
