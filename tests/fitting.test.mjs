import test from 'node:test';
import assert from 'node:assert/strict';
import {
  measurePose,
  manualPose,
  placement,
  samplePoints,
  cutPixels,
  defaults,
} from '../src/lib/studio/try-geometry.js';

test('左右肩順序不影響定位，插圖肩線與衣襬在畫面內', () => {
  const base = measurePose(samplePoints, 648, 1368);
  assert.deepEqual(
    measurePose([samplePoints[1], samplePoints[0], samplePoints[3], samplePoints[2]], 648, 1368),
    base,
  );
  const fit = placement(base, defaults, 648, 1368);
  assert.ok(fit.width > 420 && fit.width < 500 && fit.length > 375 && fit.length < 430);
  assert.equal(fit.cx, 324);
  assert.equal(fit.angle, 0);
  assert.ok(fit.cy - fit.length * 0.105 > 210 && fit.cy + fit.length * 0.895 < 660);
});
test('傾斜度跟隨肩線，側移跟隨髖部，不採用無法確認的姿勢', () => {
  const pose = measurePose(
    [
      [27, 20],
      [73, 22],
      [37, 64],
      [57, 64],
    ],
    1000,
    1100,
  );
  assert.ok(pose.angle > 0 && pose.lean < 0);
  assert.equal(
    measurePose(
      [
        [50, 20],
        [50, 20],
        [45, 28],
        [55, 28],
      ],
      640,
      1000,
    ),
    null,
  );
  assert.equal(
    measurePose(
      [
        [20, 40],
        [73, 41],
        [40, 32],
        [50, 32],
      ],
      640,
      1000,
    ),
    null,
  );
  assert.equal(
    measurePose(
      [
        [20, NaN],
        [80, 21],
        [43, 70],
        [56, 70],
      ],
      640,
      1000,
    ),
    null,
  );
});
test('手動位置和縮放使用相對值，調整不會改寫基準', () => {
  const a = manualPose(400, 800),
    b = manualPose(800, 1600);
  const settings = { ...defaults, width: 120, length: 90, x: 6, y: -8, opacity: 72, angle: 15 };
  const first = placement(a, settings, 400, 800, true),
    next = placement(b, settings, 800, 1600, true);
  for (const key of ['cx', 'cy', 'width', 'length']) assert.equal(first[key] * 2, next[key]);
  assert.equal(first.alpha, 0.72);
  assert.equal(first.cx, 224);
  assert.equal(first.cy, 144);
  assert.deepEqual(a, manualPose(400, 800));
});
const square = (transparent = false) => {
  const p = new Uint8ClampedArray(4 * 40 * 40);
  for (let y = 0; y < 40; y++)
    for (let x = 0; x < 40; x++) {
      const inside = x >= 10 && x <= 29 && y >= 5 && y <= 34;
      const logo = x >= 15 && x <= 24 && y >= 11 && y <= 16;
      p.set(
        !inside ? [247, 248, 249, transparent ? 0 : 255] : logo ? [247, 248, 249, 255] : [25, 83, 40, 255],
        4 * (y * 40 + x),
      );
    }
  return p;
};
test('去除邊界相連的背景，保留同色圖案及原圖像素', () => {
  for (const transparent of [false, true]) {
    const source = square(transparent),
      cut = cutPixels(source, 40, 40, 30);
    assert.deepEqual([cut.left, cut.top, cut.width, cut.height, cut.removed], [10, 5, 20, 30, 1000]);
    assert.equal(cut.pixels[3], 0);
    assert.equal(cut.pixels[4 * (13 * 40 + 17) + 3], 255);
    assert.deepEqual(source, square(transparent));
    assert.equal(cutPixels(source, 40, 40, 0).removed, 0);
  }
});
test('背景不明、整張同色或格式無效時不產生空白衣服', () => {
  const full = new Uint8ClampedArray(4 * 40 * 40).fill(255);
  assert.equal(cutPixels(full, 40, 40, 30).warning, true);
  assert.equal(cutPixels(full, 40, 40, 30).pixels[3], 255);
  const noisy = square();
  noisy.set([1, 2, 3, 255], 0);
  noisy.set([40, 80, 140, 255], 39 * 4);
  assert.equal(cutPixels(noisy, 40, 40, 20).warning, true);
  assert.throws(() => cutPixels(noisy, 0, 2, 35), /dimensions/);
});
test('雙臂延伸時袖口跟隨，手肘不可見或跨身時維持原方向', () => {
  const points = [
    [65, 20],
    [35, 20],
    [62, 62],
    [39, 62],
  ];
  const out = measurePose(points, 800, 940, [
    [84, 20],
    [11, 20],
  ]);
  assert.equal(out.sleeves.length, 2);
  assert.ok(out.sleeves.every((r) => r > 1 && r <= 1.25));
  assert.deepEqual(measurePose(points, 800, 940, [[42, 40], null]).sleeves, [0, 0]);
});
