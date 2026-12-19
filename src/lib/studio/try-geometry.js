// 以下座標只用於把上衣圖層放在照片上，沒有推測身體圍度。
export const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const defaults = { x: 0, y: 0, width: 100, length: 100, angle: 0, opacity: 100 };
export const samplePoints = [
  [27, 19.6],
  [73, 19.6],
  [36, 44.2],
  [64, 44.2],
];

export function measurePose(points, w, h, elbows) {
  const [p, q, r, s] = points.map(([x, y]) => [(x * w) / 100, (y * h) / 100]);
  const [left, right] = p[0] < q[0] ? [p, q] : [q, p];
  const cx = (left[0] + right[0]) / 2,
    cy = (left[1] + right[1]) / 2;
  const dx = right[0] - left[0],
    dy = right[1] - left[1];
  const angle = Math.atan2(dy, dx);
  const sx = (r[0] + s[0]) / 2 - cx,
    sy = (r[1] + s[1]) / 2 - cy;
  const length = sy * Math.cos(angle) - sx * Math.sin(angle);
  const breadth = Math.hypot(dx, dy);
  if (
    !Number.isFinite(cx + cy + length + breadth) ||
    length < 8 ||
    breadth < length * 0.34 ||
    breadth > length * 1.85 ||
    Math.abs(angle) > 0.58
  )
    return null;
  // 用可見的手肘估算短袖方向，交叉的手、太短的向量和低信心點維持原圖。
  const sleeves = [left, right].map((shoulder, index) => {
    const elbow = elbows?.[shoulder === p ? 0 : 1];
    if (!elbow) return 0;
    const ex = (elbow[0] * w) / 100 - shoulder[0],
      ey = (elbow[1] * h) / 100 - shoulder[1];
    if (Math.hypot(ex, ey) < 0.15 * length) return 0;
    const out = (ex * Math.cos(angle) + ey * Math.sin(angle)) * (index === 0 ? -1 : 1);
    const down = ey * Math.cos(angle) - ex * Math.sin(angle);
    return out <= 0 ? 0 : clamp(Math.atan2(out, down) - 0.32, 0, 1.25);
  });
  return {
    sleeves,
    cx,
    cy,
    angle,
    breadth: elbows ? Math.max(breadth, 0.68 * length) : breadth,
    length: elbows ? length * 0.94 : length,
    lean: clamp(sx * Math.cos(angle) + sy * Math.sin(angle), -breadth * 0.45, breadth * 0.45),
  };
}
export function manualPose(w, h) {
  const breadth = Math.min(0.44 * w, 0.28 * h);
  return { cx: w / 2, cy: h * 0.26, angle: 0, breadth, length: breadth * 1.21, lean: 0 };
}
export function placement(base, options, w, h, custom = false) {
  const opt = { ...defaults, ...options };
  const width = (base.breadth * (custom ? 1.68 : 1.56) * clamp(opt.width, 30, 210)) / 100;
  const length = (base.length * 1.17 * clamp(opt.length, 30, 210)) / 100;
  return {
    cx: base.cx + (w * clamp(opt.x, -90, 90)) / 100,
    cy: base.cy + (h * clamp(opt.y, -90, 90)) / 100,
    angle: base.angle + (clamp(opt.angle, -45, 45) * Math.PI) / 180,
    width,
    length,
    lean: (base.lean * length) / base.length,
    alpha: clamp(opt.opacity, 15, 100) / 100,
  };
}

const diff = (r, g, b, c) => Math.max(Math.abs(r - c[0]), Math.abs(g - c[1]), Math.abs(b - c[2]));
// 檢查與邊界連通的像素，保留被衣服包圍的圖案。若背景不一致或去掉過多，交回原圖供調整。
export function cutPixels(input, w, h, tolerance) {
  const data = new Uint8ClampedArray(input);
  const total = w * h;
  if (total < 1 || data.length !== total * 4) throw Error('dimensions');
  const all = { pixels: data, left: 0, top: 0, width: w, height: h, removed: 0 };
  if (!tolerance) return all;
  const seeds = [0, w - 1, total - w, total - 1].map((i) => Array.from(data.subarray(i * 4, i * 4 + 4)));
  const clear = seeds.filter((c) => c[3] < 32).length >= 3;
  const solid = seeds.filter((c) => c[3] >= 32);
  const bg = solid.find((c) => solid.filter((d) => diff(d[0], d[1], d[2], c) < 28).length >= 3);
  if (!bg && !clear) return { ...all, warning: true };
  const q = new Uint32Array(total),
    seen = new Uint8Array(total);
  let tail = 0,
    head = 0;
  function visit(i) {
    if (seen[i]) return;
    seen[i] = 1;
    const a = i * 4;
    if (data[a + 3] < 32 || (!clear && diff(data[a], data[a + 1], data[a + 2], bg) <= tolerance)) q[tail++] = i;
  }
  for (let x = 0; x < w; x++) {
    visit(x);
    visit(total - w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    visit(y * w);
    visit(y * w + w - 1);
  }
  while (head < tail) {
    const i = q[head++];
    if (i % w) visit(i - 1);
    if (i % w < w - 1) visit(i + 1);
    if (i >= w) visit(i - w);
    if (i < total - w) visit(i + w);
  }
  if (tail > total * 0.975 || tail < total * 0.02) return { ...all, warning: true };
  for (let j = 0; j < tail; j++) {
    const offset = q[j] * 4;
    data[offset] = data[offset + 1] = data[offset + 2] = data[offset + 3] = 0;
  }
  let left = w,
    top = h,
    right = 0,
    bottom = 0;
  for (let i = 0; i < total; i++) {
    if (data[i * 4 + 3] < 32) continue;
    const x = i % w,
      y = Math.floor(i / w);
    left = Math.min(left, x);
    right = Math.max(right, x);
    top = Math.min(top, y);
    bottom = Math.max(bottom, y);
  }
  if (right <= left || bottom <= top || right - left < w * 0.08 || bottom - top < h * 0.08)
    return { ...all, pixels: new Uint8ClampedArray(input), warning: true };
  return { pixels: data, left, top, width: right - left + 1, height: bottom - top + 1, removed: tail };
}
