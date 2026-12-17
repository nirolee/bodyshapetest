import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {formatMeasurementRatio} from '../src/lib/measurement-form.js';
test('high-hip ratio has bounded decimals without binary floating-point tails', () => {
 assert.equal(formatMeasurementRatio(90,65),'1.3846');
 assert.equal(formatMeasurementRatio(91,70),'1.3');
 assert.equal(formatMeasurementRatio(83.51,70),'1.193');
});
test('all calculators submit, validate and report only after making result visible', () => {
 for(const file of ['BodyCalculator','RatioCalculator','KibbeQuiz']) {
  const s=readFileSync(new URL('../src/components/'+file+'.astro', import.meta.url),'utf8');
  assert.match(s,/funnel.submit\(/); assert.match(s,/funnel.invalid\('missing_input'(?:, [^)]*)?\)/);
  assert.ok(s.indexOf('funnel.result()') > s.indexOf('out.hidden = false'));
 }
 const female=readFileSync(new URL('../src/components/BodyCalculator.astro',import.meta.url),'utf8');
 assert.match(female,/funnel.invalid\('needs_high_hip', 'highHip'\)/);
 assert.match(female,/funnel.submit\('shared_link'\)/);
 const ratio=readFileSync(new URL('../src/components/RatioCalculator.astro',import.meta.url),'utf8');
 assert.match(ratio,/submitSource = 'shared_link'; form.requestSubmit\(\)/);
});
