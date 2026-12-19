import { fashion } from './figure.js';
import { cutPixels, placement } from './try-geometry.js';
export const fabrics = ['#156050', '#9f4335', '#384e72', '#e4cfb4', '#b99eb8'];
function sheet(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
export async function dressForm(mens) {
  const svg = fashion(0, 'full', { id: 'form', baseLayer: true, mens, top: 'tee', shoe: 'sneaker' });
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  await img.decode();
  const c = sheet(648, 1368);
  const ctx = c.getContext('2d');
  const paper = ctx.createLinearGradient(0, 0, 0, 1368);
  paper.addColorStop(0, '#f7f2e9');
  paper.addColorStop(1, '#e9dfd0');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, c.width, c.height);
  ctx.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
// 自繪上衣。領口、接縫、滾邊、陰影和花紋都跟著同一個圖層變化。
export function sketch(kind, color) {
  const c = sheet(600, 600),
    ctx = c.getContext('2d');
  const v = kind === 'v',
    striped = kind === 'stripe';
  const neck = v ? 'Q247 70 300 130Q353 70 374 5' : 'C232 95 368 95 374 5';
  const outline = new Path2D(
    'M226 5' +
      neck +
      ' Q424 27 492 51 Q519 69 543 119 L598 225 Q564 252 506 273 L477 216 Q472 294 483 392 L495 576 Q441 598 297 598 Q148 598 105 576 L117 392 Q128 294 123 216 L94 273 Q36 252 2 225 L57 119 Q81 69 108 51 Q176 27 226 5Z',
  );
  const line = (path, color, width = 3) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(new Path2D(path));
  };
  ctx.save();
  ctx.clip(outline);
  ctx.fillStyle = /^#[0-9a-f]{6}$/i.test(color) ? color : fabrics[0];
  ctx.fillRect(0, 0, 600, 600);
  if (striped) {
    for (let y = 134; y < 575; y += 33) {
      const wave = new Path2D(
        'M0 ' + y + ' Q120 ' + (y - 4) + ' 298 ' + (y + 4) + ' Q492 ' + (y + 10) + ' 600 ' + y,
      );
      ctx.strokeStyle = 'rgba(255,250,234,.88)';
      ctx.lineWidth = 12;
      ctx.stroke(wave);
    }
  }
  const gradient = ctx.createLinearGradient(0, 0, 600, 25);
  for (const [x, tone] of [
    [0, '#050d1866'],
    [0.09, '#ffffff1a'],
    [0.19, '#1114204d'],
    [0.25, '#0b170f07'],
    [0.34, '#ffffff10'],
    [0.48, '#0c173116'],
    [0.67, '#ffffff11'],
    [0.78, '#0c14262d'],
    [0.82, '#04071860'],
    [0.94, '#ffffff1a'],
    [1, '#08101b55'],
  ])
    gradient.addColorStop(x, tone);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 600, 600);
  const seam = 'rgba(18,21,25,.3)',
    highlight = 'rgba(255,250,234,.28)';
  line('M226 5' + neck, '#030e1c4f', 39);
  line('M226 5' + neck, highlight, 32);
  line('M4 203Q47 234 106 250M496 250Q554 232 597 203', highlight, 12);
  line('M4 216Q47 244 106 262M496 262Q554 244 597 216M102 558Q264 595 497 559', seam, 4);
  line('M104 566Q264 603 497 567', highlight, 3);
  for (let j = 0; j < 2; j++) {
    ctx.save();
    if (j) {
      ctx.translate(600, 0);
      ctx.scale(-1, 1);
    }
    line('M105 54Q160 115 122 222', seam, 4);
    line('M112 54Q167 115 128 222', highlight, 2);
    line('M58 153Q74 178 104 186M136 222Q148 274 172 291', seam, 3);
    ctx.fillStyle = 'rgba(7,13,27,.13)';
    ctx.fill(
      new Path2D('M116 201Q146 241 192 262Q150 257 148 311L123 464Q120 302 116 201M119 565L167 453L144 573Z'),
    );
    line('M212 518Q190 441 200 383M176 241Q160 233 139 164', highlight, 3);
    ctx.restore();
  }
  if (!striped && !v) {
    line('M352 181L446 181L445 271L399 292L352 270Z', seam, 4);
    line('M354 190L444 190M359 266L398 284L439 266', highlight, 3);
    ctx.fillStyle = '#c6a572';
    ctx.fillRect(427, 172, 20, 14);
  }
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = seam;
  ctx.stroke(outline);
  return c;
}
export function removeBackground(canvas, tolerance) {
  const pixels = canvas
    .getContext('2d', { willReadFrequently: true })
    .getImageData(0, 0, canvas.width, canvas.height);
  const cut = cutPixels(pixels.data, pixels.width, pixels.height, tolerance);
  const c = sheet(cut.width, cut.height);
  const image = new ImageData(cut.pixels, pixels.width, pixels.height);
  c.getContext('2d').putImageData(image, -cut.left, -cut.top);
  return { canvas: c, warning: cut.warning };
}
// 若手臂打開，按可見手肘方向帶動兩個短袖。保持胸前印花不旋轉。
// 只快取正在預覽的衣服，既不改動原始縮圖，也不把人物寫進衣櫥。
const adapted = new WeakMap();
function fitSleeves(top, angles) {
  const result = { img: top, pad: 0 };
  if (!angles?.some((a) => a > 0.12)) return result;
  const cached = adapted.get(top);
  if (cached?.angles === angles) return cached;
  const w = top.width,
    h = top.height;
  if (w / h < 0.62 || w / h > 1.6 || top.getContext('2d').getImageData(0, 0, 1, 1).data[3] > 20) return result;
  const gap = Math.ceil(0.46 * Math.max(w, h)),
    layer = sheet(w + 2 * gap, h + 2 * gap),
    ctx = layer.getContext('2d');
  const split = 0.19 * w,
    base = 0.46 * h;
  ctx.translate(gap, gap);
  for (const [i, angle] of angles.entries()) {
    const dir = i === 0 ? 1 : -1,
      axis = i === 0 ? split : w - split;
    const sx = i === 0 ? 0 : w - split - 0.045 * w;
    ctx.save();
    ctx.translate(axis, 0.147 * h);
    ctx.rotate(dir * angle);
    ctx.translate(-axis, -0.147 * h);
    ctx.drawImage(top, sx, 0, split + 0.045 * w, base, sx, 0, split + 0.045 * w, base);
    ctx.restore();
  }
  ctx.beginPath();
  ctx.rect(split - 1, 0, w - 2 * split + 2, h);
  ctx.rect(0, base - 1, w, h - base + 1);
  ctx.clip();
  ctx.drawImage(top, 0, 0);
  const ready = { img: layer, pad: gap, angles };
  adapted.set(top, ready);
  return ready;
}

export function drawPreview(canvas, person, garment, pose, adjust, original, custom) {
  if (canvas.width !== person.width || canvas.height !== person.height) {
    canvas.width = person.width;
    canvas.height = person.height;
  }
  const ctx = canvas.getContext('2d');
  const { width: w, height: h } = person;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(person, 0, 0);
  if (original || !garment || !pose) return;
  const p = placement(pose, adjust, w, h, custom);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = p.alpha;
  ctx.translate(p.cx, p.cy);
  ctx.rotate(p.angle);
  // 由兩肩決定斜率，衣襬沿軀幹軸線平移，手動調整在同一座標系統上套用。
  ctx.transform(1, 0, p.lean / p.length, 1, 0, 0);
  ctx.shadowColor = 'rgba(15,20,25,.24)';
  ctx.shadowOffsetY = Math.max(1, p.length * 0.012);
  ctx.shadowBlur = Math.min(14, p.width * 0.022);
  const { img, pad } = fitSleeves(garment, pose.sleeves);
  const ex = (pad * p.width) / garment.width,
    ey = (pad * p.length) / garment.height;
  ctx.drawImage(img, -p.width / 2 - ex, -p.length * 0.105 - ey, p.width + 2 * ex, p.length + 2 * ey);
  ctx.restore();
}
export const asPNG = (canvas) =>
  new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('export'))), 'image/png');
  });
