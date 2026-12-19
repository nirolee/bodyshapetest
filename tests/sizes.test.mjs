import test from 'node:test';
import assert from 'node:assert/strict';
import { sampleTable, parseTable, fitSizes, toCM } from '../src/lib/studio/sizes.js';

const check = (s, opt = {}) => {
  const table = parseTable(s);
  if (table.error) return table;
  return fitSizes(table, {
    map: table.keys,
    kind: 'dress',
    mode: 'body',
    chartUnit: 'cm',
    inputUnit: 'cm',
    target: { chest: 89, waist: 68, hips: 95 },
    ...opt,
  });
};
test('雙語範例使用三欄，不由身材分類或字母順序決定尺碼', () => {
  for (const zh of [true, false]) {
    const result = check(sampleTable(zh));
    assert.equal(result.status, 'fit');
    assert.equal(result.rows[0].label, 'M');
    assert.equal(result.rows[0].worst, 0);
    assert.deepEqual(result.missing, []);
    assert.deepEqual(
      result.rows.find((r) => r.label === 'S').details.map((d) => d.delta),
      [-4, -3, -4],
    );
  }
});
test('橫向表格、公分欄名、全形及非英文連字號', () => {
  const t = parseTable('尺碼 Ｓ Ｍ Ｌ\n臀圍 86～91 92–97 98-103\n腰圍 60-65 66 至 71 72-77');
  assert.ok(t.rotated);
  assert.deepEqual(t.keys, ['hips', 'waist']);
  assert.deepEqual(t.rows[1].cells, [
    [92, 97],
    [66, 71],
  ]);
  const result = check('Size 38 40 42\nChest 82 89 104\nWaist 65 68 80');
  assert.equal(result.rows[0].label, '40');
  assert.deepEqual(result.missing, ['hips']);
  assert.equal(check('Size Bust(cm) Waist Hips Length\nL 89 68 95 125').status, 'fit');
});
test('單位必須核對，英吋與公分可交叉比對', () => {
  assert.equal(toCM(35, 'in'), 88.9);
  const chart = 'Size Chest (in)\nM 34-36\nL 36-38';
  assert.equal(check(chart).error, 'units');
  assert.equal(check(chart, { chartUnit: 'in' }).rows[0].label, 'M');
  assert.equal(check('Size Chest\nXL 88.9', { target: { chest: 35 }, inputUnit: 'in' }).status, 'fit');
  assert.equal(check('Size Chest\nS 34in\nL 90cm').error, 'units');
});
test('介於兩碼或超過範圍時不給單一保證，重疊時顯示所有符合列', () => {
  const between = check(sampleTable(false), { target: { chest: 85.5, hips: 94, waist: 62 } });
  assert.equal(between.status, 'between');
  assert.equal(between.matched, 0);
  const out = check(sampleTable(false), { target: { hips: 119, waist: 68 } });
  assert.equal(out.status, 'outside');
  assert.deepEqual(out.outside, ['hips']);
  const overlap = check('Size Waist\nM 66-69\nL 68-72');
  assert.equal(overlap.status, 'overlap');
  assert.equal(overlap.matched, 2);
  assert.equal(overlap.rows[0].label, 'M');
});
test('平量保持原寬，不使用人體值或自動加倍，成衣尺寸單獨確認', () => {
  const table = '尺寸 胸寬 衣長\nS 44 60\nM 46 62';
  assert.equal(check(table).error, 'conflict');
  const flat = check(table, { mode: 'flat', target: { chest: 44 } });
  assert.equal(flat.status, 'fit');
  assert.equal(flat.rows[0].details[0].lo, 44);
  assert.equal(check('成衣尺寸\nSize Waist\nL 68').error, 'conflict');
  assert.equal(check('成衣尺寸\nSize Waist\nL 68', { mode: 'garment' }).status, 'fit');
});
test('只使用指定欄，缺少部分資料要顯示，不能替用未知欄或默認為零', () => {
  const s = 'S 60-65 86-91\nM 66-71 92-97';
  assert.equal(check(s).error, 'mapping');
  assert.equal(check(s, { map: ['waist', 'waist'] }).error, 'mapping');
  assert.equal(check(s, { map: ['waist', 'hips'], kind: 'top' }).error, 'missing');
  const result = check(s, { map: ['waist', 'hips'], kind: 'pants', target: { waist: 68 } });
  assert.equal(result.rows[0].label, 'M');
  assert.deepEqual(result.missing, ['hips']);
  assert.equal(check('Size Chest\nM 90', { target: { chest: '1e2' } }).error, 'input');
  assert.equal(check('Size Chest\nM 90', { target: { chest: '44.123' } }).error, 'input');
  assert.equal(check('Size Chest\nM 980').error, 'scale');
});
test('表格有錯就指出行數，不能略過欄位、錯行或錯字', () => {
  const cases = [
    ['Size Waist Hips\nM 68 95\nL 70', 'columns'],
    ['S 65 84\nS 68 91', 'duplicate'],
    ['S 90-70', 'value'],
    ['M <>', 'value'],
    ['<img> 63', 'label'],
    ['M 65,5 76,5', 'decimal'],
    ['Size S M L\nChest 88 92', 'label'],
    ['Size cm\nM 89', 'columns'],
    ['M 0', 'value'],
  ];
  for (const [txt, err] of cases) {
    const result = parseTable(txt);
    assert.equal(result.error, err, txt);
    assert.ok(result.line > 0);
  }
  assert.equal(parseTable('A'.repeat(6001)).error, 'long');
});
test('選擇部位後，不讓未用的量測干擾結果', () => {
  const result = check(sampleTable(true), { kind: 'top', target: { chest: 89, waist: 128, hips: 140 } });
  assert.deepEqual(result.used, ['chest']);
  assert.equal(result.status, 'fit');
  const alt = check('Size Waist Hips\n34 68 96\n36 72 94', { kind: 'pants', target: { waist: 68, hips: 94 } });
  assert.equal(alt.status, 'between');
  assert.equal(alt.rows[0].label, '34');
});
test('不將未知表頭猜成臀圍，先確認才能計算', () => {
  const chart = '尺碼 胸圍 腰圍 BE\nM 88 68 94';
  assert.equal(check(chart, { map: ['chest', 'waist', 'pending'] }).error, 'mapping');
  assert.deepEqual(check(chart, { map: ['chest', 'waist', 'skip'] }).missing, ['hips']);
  assert.equal(
    check(chart, { map: ['chest', 'waist', 'hips'], target: { chest: 88, waist: 68, hips: 94 } }).status,
    'fit',
  );
});
