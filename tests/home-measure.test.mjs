import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bindHomeMeasure } from '../src/lib/home-measure.js';
import { setupMeasurements } from '../src/lib/measurement-form.js';

function instrument(t, supportsObserver = true) {
  let input, observer, timer;
  const events = [];
  const doc = new EventTarget();
  doc.visibilityState = 'visible';
  const fields = {
    ownerDocument: doc,
    addEventListener(name, handler) { assert.equal(name, 'input'); input = handler; },
    removeEventListener(name, handler) { if (input === handler) input = null; },
  };
  globalThis.window = {
    gtag: (...args) => events.push(args),
    IntersectionObserver: supportsObserver && class {
      constructor(fn) { observer = fn; }
      observe(target) { assert.equal(target, fields); }
      disconnect() { observer = null; }
    },
    setTimeout(fn, ms) { assert.equal(ms, 500); timer = fn; },
    clearTimeout() { timer = null; },
  };
  t.after(() => { delete globalThis.window; });
  bindHomeMeasure(fields);
  return {
    events,
    show: ratio => observer?.([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]),
    tick: () => timer?.(),
    tab(state) { doc.visibilityState = state; doc.dispatchEvent(new Event('visibilitychange')); },
    edit(isTrusted = true, numeric = true) {
      input?.({ isTrusted, target: {
        matches: selector => numeric && selector === 'input[type="number"]',
        get value() { throw new Error('埋点不得读取尺寸'); },
      } });
    },
  };
}

test('首页曝光要求前台可见至少一半并停留半秒，回到页面不会重复计数', t => {
  const s = instrument(t);
  s.show(.49); s.tick();
  s.show(.7); s.show(.3); s.tick();
  s.show(.5); s.tab('hidden'); s.tick();
  assert.deepEqual(s.events, []);
  s.tab('visible'); s.tick(); s.show(.9); s.tick();
  assert.deepEqual(s.events, [['event', 'home_measure_view', {}]]);
});

test('只记首次真实数字输入，预填、切换单位不算开始，也不传数值', t => {
  const s = instrument(t);
  s.show(1); s.edit(false); s.edit(true, false);
  assert.deepEqual(s.events, []);
  s.edit(); s.tick(); s.edit();
  assert.deepEqual(s.events, [['event','home_measure_view',{}], ['event','home_measure_start',{}]]);
});

test('无法观察可见性时仍记录真实输入，不推算曝光', t => {
  const s = instrument(t, false);
  s.edit(); s.edit();
  assert.deepEqual(s.events, [['event','home_measure_start',{}]]);
});

test('单位换算紧凑显示保留原计算精度，其他页面仍按六位小数显示', () => {
  for (const digits of [2, undefined]) {
    const input = Object.assign(new EventTarget(), { value: '90.12345', removeAttribute() {} });
    const radio = Object.assign(new EventTarget(), { value: 'cm' });
    const form = {
      elements: { namedItem: () => input },
      querySelector: () => radio,
      querySelectorAll(s) { return s === 'input[type=number]' ? [input] : s === 'input[name=unit]' ? [radio] : []; },
    };
    const { read } = setupMeasurements(form, { displayDigits: digits });
    for (const unit of ['in','cm','in']) {
      radio.value = unit;
      radio.dispatchEvent(new Event('change'));
      assert.equal(read('waist'), 90.12345);
      assert.equal(input.value, String(Number((90.12345 / (unit === 'cm' ? 1 : 2.54)).toFixed(digits ?? 6))));
    }
    input.value = '30'; input.dispatchEvent(new Event('input'));
    assert.equal(read('waist'), 30 * 2.54);
  }
});
