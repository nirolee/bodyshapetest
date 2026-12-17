import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EVENTS, resultParams, track, createToolTracker } from '../src/lib/analytics.js';

test('GA allowlist drops measurements, URLs and unrecognized events or enum values', () => {
  const calls = [];
  globalThis.window = { gtag: (...args) => calls.push(args) };
  try {
    track(EVENTS.findShape, { has_high_hip: true, bust: 91, highHip: 96 });
    track(EVENTS.resultShown, { ...resultParams('hourglass', { cm: 1.5 }, 37), waist: 66, url: '?hips=94' });
    track(EVENTS.shareCopy, { link: '?bust=91' });
    track('waist', { waist: 66 });
    track(EVENTS.resultShown, { shape: '91', stability: 'near', whr_bucket: '37' });
    track(EVENTS.findShape, { has_high_hip: 96 });
    assert.deepEqual(calls, [
      ['event', 'find_shape', { has_high_hip: true }],
      ['event', 'result_shown', { shape: 'hourglass', stability: 'near', whr_bucket: 'p25_49' }],
      ['event', 'share_copy', {}],
    ]);
  } finally { delete globalThis.window; }
});

test('GA missing, blocked or throwing never interrupts callers', () => {
  assert.doesNotThrow(() => track(EVENTS.needsHighHip));
  for (const gtag of [undefined, null, () => { throw new Error('blocked'); }]) {
    globalThis.window = { gtag };
    try { assert.doesNotThrow(() => track(EVENTS.shareDownload)); }
    finally { delete globalThis.window; }
  }
});

test('stability and percentile boundaries produce only coarse result parameters', () => {
  assert.equal(resultParams('oval', { cm: 2 }, 24).stability, 'near');
  assert.equal(resultParams('oval', { cm: 2.1 }, 25).stability, 'stable');
  assert.equal(resultParams('oval', null, 100).stability, 'rock_solid');
  for (const [p, bucket] of [[0, 'p0_24'], [24, 'p0_24'], [25, 'p25_49'], [49, 'p25_49'], [50, 'p50_74'], [74, 'p50_74'], [75, 'p75_100'], [100, 'p75_100']]) {
    assert.equal(resultParams('oval', null, p).whr_bucket, bucket);
  }
});


test('all four tools emit distinct attempts, validation failures and visible results', () => {
  const calls = [];
  globalThis.window = { gtag: (...args) => calls.push(args) };
  try {
    for (const tool of ['female', 'men', 'whr', 'kibbe']) {
      const flow = createToolTracker(tool);
      flow.submit(); flow.invalid('missing_input');
      flow.submit(); flow.result();
      flow.submit('shared_link'); flow.result();
      assert.deepEqual(calls.splice(0), [
        ['event', 'tool_submit', {tool, source:'manual'}],
        ['event', 'tool_validation_error', {tool, source:'manual', reason:'missing_input'}],
        ['event', 'tool_submit', {tool, source:'manual'}],
        ['event', 'tool_result', {tool, source:'manual'}],
        ['event', 'tool_submit', {tool, source:'shared_link'}],
        ['event', 'tool_result', {tool, source:'shared_link'}],
      ]);
    }
    track(EVENTS.toolResult, {tool:'men',source:'manual',waist:65,ratio:0.8,answers:[1,2]});
    assert.deepEqual(calls.pop(), ['event','tool_result',{tool:'men',source:'manual'}]);
    for (const [event, values] of [[EVENTS.toolResult,{tool:'hips',source:'manual'}], [EVENTS.toolSubmit,{tool:'men',source:'?waist=65'}], [EVENTS.toolValidationError,{tool:'men',source:'manual',reason:'waist=65'}]]) track(event,values);
    assert.equal(calls.length,0);
  } finally { delete globalThis.window; }
});

test('validation field is a name, never a measurement', () => {
  const calls = [];
  globalThis.window = { gtag: (_, __, params) => calls.push(params) };
  try {
    const tracker = createToolTracker('female');
    tracker.invalid('missing_input', 'waist');
    tracker.invalid('out_of_range', 'waist=66');
    assert.equal(calls[0].field, 'waist');
    assert.equal('field' in calls[1], false);
  } finally { delete globalThis.window; }
});
