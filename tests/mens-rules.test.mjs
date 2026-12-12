import test from 'node:test';
import assert from 'node:assert/strict';
import { classifyMale, flipDistance } from '../src/lib/body-shape.js';
import { encodeShare, decodeShare } from '../src/lib/result-card.js';
import { EVENTS, track } from '../src/lib/analytics.js';

const cases = [
  [40,36,36,'oval'], [40,32,36,'inverted_triangle'], [40,31,36,'trapezoid'],
  [39,30,40,'trapezoid'], [38,31,40,'rectangle'],
  [40,32,36.41,'rectangle'], [40,32,36.40,'inverted_triangle'], [40,32,36.39,'inverted_triangle'],
  [36.41,27.41,40,'trapezoid'], [36.4,27.4,40,'triangle'], [36.39,27.39,40,'triangle'],
  [40,31.01,36,'inverted_triangle'], [40,31,36,'trapezoid'], [40,30.99,36,'trapezoid'],
  [40,31.01,39,'rectangle'], [40,31,39,'trapezoid'], [40,30.99,39,'trapezoid'],
];
const fromInches = (chest,waist,hips) => ({ chest: chest*2.54, waist: waist*2.54, hips: hips*2.54 });
test('五组男性示例及两侧 3.6、9 英寸边界在两种单位一致', () => {
  for (const [c,w,h,expected] of cases) {
    const raw = fromInches(c,w,h);
    const cm = Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,+v.toFixed(5)]));
    for (const data of [raw,cm]) assert.equal(classifyMale(data),expected,JSON.stringify(data));
  }
});
test('推荐复测一项，不改变原始输入', () => {
  const values = fromInches(39,30,40);
  const nearest = flipDistance(values,classifyMale);
  assert.deepEqual(nearest,{ measure:'chest', cm:0.1, direction:-1, to:'rectangle' });
  assert.equal(classifyMale({...values, [nearest.measure]:values[nearest.measure]-nearest.cm}),'rectangle');
  assert.equal(classifyMale(values),'trapezoid');
});
test('主动复制原结果时，保留毫厘之差，避免重新打开后改变分类', () => {
  globalThis.location = {origin:'https://example.test',pathname:'/men/'};
  try {
    for (const [c,w,h,expected] of cases) for(const unit of ['cm','in']) {
      const url = new URL(encodeShare(fromInches(c,w,h),unit));
      assert.equal(url.search,'');
      assert.equal(classifyMale(decodeShare(url.hash)),expected,unit+' '+[c,w,h]);
    }
    assert.equal(classifyMale(decodeShare('?chest=101.6&waist=81.28&hips=92.456&u=in')),'inverted_triangle');
  } finally { delete globalThis.location; }
});
test('复测事件仅发送步骤', () => {
  const calls = [];
  globalThis.window = {gtag:(...args)=>calls.push(args)};
  try {
    for (const event of [EVENTS.recheckStart,EVENTS.recheckComplete]) track(event,{waist:60, shape:'oval', updated:59});
    assert.deepEqual(calls,[['event','men_recheck_start',{}],['event','men_recheck_complete',{}]]);
  } finally {delete globalThis.window;}
});
