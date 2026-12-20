// 本站男裝圖解。五組固定紙樣與穿法，沒有使用或推算訪客的身體數值。
// 執行 node scripts/render-menswear.mjs 重新繪製，正常建置直接使用已存的圖片。
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';
import { mensLook } from '../src/lib/studio/mens-looks.js';

const patterns = {
  // 肩、胸、腰、臀的示意半寬，膚色、頭髮與背景
  trapezoid: [107, 98, 75, 88, '#bf805f', '#282627', '#e4ded4'],
  inverted_triangle: [118, 108, 86, 82, '#97654c', '#252329', '#d9e4df'],
  rectangle: [95, 87, 80, 86, '#cf9369', '#272327', '#e7dfd1'],
  triangle: [91, 82, 82, 106, '#aa684d', '#33221d', '#d6e2e1'],
  oval: [104, 103, 113, 101, '#c28761', '#444240', '#eaded3'],
};
const path = (d, fill, extra = '') => '<path d="' + d + '" fill="' + fill + '" ' + extra + '/>';
const line = (d, stroke = '#988b79', width = 1.6) =>
  path(d, 'none', 'stroke="' + stroke + '" stroke-width="' + width + '"');
const dot = (x, y, r, fill) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"/>';
const pair = (p) => p + '<g transform="scale(-1 1)">' + p + '</g>';
const heads = [
  'M-46 91Q-55 67-44 54L-50 55Q-38 25-9 28Q36 15 47 54L43 89L36 91L33 57Q12 63-20 57L-32 64L-37 92Z',
  'M-42 88Q-53 35-26 30Q-10 19 27 29Q52 32 41 86L35 69L30 52Q4 47-30 53L-38 88Z',
  'M-44 90Q-53 66-45 48Q-42 31-24 31Q-3 14 28 31L44 25Q56 54 42 90L36 80L29 53Q4 71-18 64L-30 59L-38 92Z',
  'M-44 88Q-63 67-48 53Q-53 31-32 34Q-24 12-8 26Q5 11 22 26Q45 17 43 40Q58 42 50 59L43 89L36 75Q36 55 22 60Q12 51 3 62Q-5 69-14 61Q-31 50-35 77Z',
  'M-44 88Q-50 65-44 48Q-40 30-24 35Q0 17 24 32Q49 30 44 83L35 77L30 52Q8 62-12 58L-29 52L-38 90Z',
];
function figure(key, variant) {
  const [s, c, w, h, skin, hair] = patterns[key];
  const index = Object.keys(patterns).indexOf(key);
  const { piece, aim } = mensLook(key, false);
  const opened = variant && aim === 2;
  const full = variant && aim === 0;
  const half = variant && aim === 1;
  const x = Math.max(s + 19, h + 27, w + 26);
  const hem = Math.max(w + 4, h + 4);
  const fabric = 'url(#cloth)';
  const pants = ['url(#blue)', 'url(#slate)', 'url(#tan)'][piece];
  const out = [];
  out.push(path('M-29 110H29L31 150L66 171L0 241L-66 171L-31 150Z', skin));
  out.push(path('M-29 121L29 115V148L0 165L-29 137Z', '#592515', 'opacity=".35"'));
  out.push(pair(path('M35 81Q56 69 44 102L35 108Z', skin)));
  out.push(
    path('M-42 66Q-43 34 0 34T42 66L37 107Q33 123 10 136Q0 141-10 136Q-33 123-37 107Z', 'url(#face)'),
  );
  out.push(path(heads[index], hair));
  out.push(
    pair(
      path('M8 80Q19 74 30 79L32 82Q16 80 9 84Z', hair) +
        line('M12 90Q20 86 27 90', '#392b24', 2.2) +
        dot(19, 90, 2.6, '#322925'),
    ),
  );
  out.push(line('M-1 90L-5 104L2 106M-10 115Q0 121 11 115', '#804832', 2));
  if (index === 2)
    out.push(
      pair(
        '<rect x="5" y="82" width="31" height="20" rx="7" fill="none" stroke="#2c3635" stroke-width="3"/>',
      ) + line('M-5 87H5', '#2c3635', 3),
    );
  if (index === 4) out.push(pair(path('M43 53L37 83L30 54L41 47Z', '#99968d')));
  if (index === 3)
    out.push(path('M-37 105Q-29 111-21 117L-7 125H7L21 117Q29 111 37 105L30 122Q0 156-30 122Z', hair));

  // 固定雙手與袖口，讓左右兩個版本只在衣襬及開扣方式上有差別。
  out.push(
    pair(
      path(
        'M' +
          (x - 24) +
          ' 330L' +
          (x + 16) +
          ' 328Q' +
          (x + 24) +
          ' 369 ' +
          (x + 7) +
          ' 466L' +
          (x + 11) +
          ' 499Q' +
          x +
          ' 545 ' +
          (x - 6) +
          ' 521L' +
          (x - 13) +
          ' 501Q' +
          (x - 20) +
          ' 524 ' +
          (x - 23) +
          ' 497L' +
          (x - 13) +
          ' 466Z',
        skin,
      ) + line('M' + (x - 15) + ' 471L' + (x - 4) + ' 482L' + (x - 11) + ' 506', '#743b2e', 1.4),
    ),
  );
  out.push(
    pair(
      path(
        'M' +
          (s - 19) +
          ' 166Q' +
          (s + 20) +
          ' 162 ' +
          (x + 11) +
          ' 245L' +
          (x + 25) +
          ' 317L' +
          (x + 20) +
          ' 363L' +
          (x - 23) +
          ' 364L' +
          (x - 32) +
          ' 297L' +
          (s - 37) +
          ' 201Z',
        fabric,
        'stroke="#ac9f91"',
      ) +
        line('M' + (x + 7) + ' 253l-12 47 14 12-20 14M' + (x + 23) + ' 314l-12 9 9 9') +
        path('M' + (x - 26) + ' 327l50-4 3 21-4 17-48 4Z', '#f4efe5', 'stroke="#b9ac9d"') +
        line('M' + (x - 23) + ' 345l44-6'),
    ),
  );
  const leg = piece === 1 ? 10 : 0;
  out.push(
    pair(
      path(
        'M0 361H' + w + 'Q' + (h + 7) + ' 423 ' + h + ' 468L' + (h + leg) + ' 730H10L2 484L0 470Z',
        pants,
      ),
    ),
  );
  out.push(
    pair(
      line('M' + (w - 9) + ' 385L' + (h - 6) + ' 465L' + (h + leg - 7) + ' 724', '#f7e8c8', 1.2) +
        line(
          'M' + (w - 39) + ' 389Q' + (h - 34) + ' 414 ' + (h - 6) + ' 421M16 389L16 442Q16 463 0 464',
          '#162332',
          1.7,
        ) +
        path('M7 477L44 493L23 487L21 717L12 718Z', '#151d28', 'opacity=".28"') +
        line('M' + (h - 13) + ' 595l-10 40 5 29', '#ffffff', 0.7),
    ),
  );
  out.push(
    '<rect x="' +
      (-w - 1) +
      '" y="365" width="' +
      (2 * w + 2) +
      '" height="22" rx="6" fill="#43332a"/><rect x="-15" y="364" width="30" height="24" rx="3" fill="none" stroke="#c6b58e" stroke-width="4"/>',
  );
  out.push(pair('<rect x="47" y="358" width="10" height="34" rx="2" fill="' + pants + '"/>'));
  if (opened)
    out.push(
      path(
        'M-55 160Q0 202 55 160L' + (w - 3) + ' 358Q0 374 ' + (-w + 3) + ' 358Z',
        '#fefefe',
        'stroke="#ccc4b9"',
      ),
    );
  const side =
    'M32 139L' +
    s +
    ' 167Q' +
    (s - 11) +
    ' 194 ' +
    (c + 1) +
    ' 230Q' +
    (c - 3) +
    ' 284 ' +
    (w + 7) +
    ' 337';
  let edge = full
    ? 'Q' + (w + 12) + ' 353 ' + (w - 1) + ' 362L-1 362'
    : half
      ? 'L' + hem + ' 426Q' + (hem - 52) + ' 427 23 365L-1 363'
      : opened
        ? 'L' + hem + ' 443Q' + (hem - 22) + ' 452 39 455L29 248L29 176'
        : 'L' + hem + ' 428Q' + (hem - 22) + ' 451 -1 453';
  out.push(
    pair(
      path(side + edge + 'L-1 214L26 154Z', fabric, 'stroke="#b6a997"') +
        line(
          'M' +
            (s - 11) +
            ' 173Q' +
            (s - 18) +
            ' 196 ' +
            (c - 12) +
            ' 218M' +
            (c - 21) +
            ' 226l-7 59 11 28',
          '#cfc5b7',
          1.4,
        ),
    ),
  );
  out.push(
    pair(
      path('M32 138L54 165L39 210L19 183L-1 216L24 158Z', '#faf8ef', 'stroke="#b8ab9a" stroke-width="1.4"'),
    ),
  );
  out.push(
    path('M' + (c - 69) + ' 224h47v46l-23 8-24-8Z', 'none', 'stroke="#baafa3"') +
      line('M' + (c - 69) + ' 231h47'),
  );
  const n = full || half ? 5 : 7;
  if (!opened)
    out.push(path('M-7 210H7V' + (full || half ? 361 : 452) + 'H-7Z', '#ede7d9', 'stroke="#c6bbad"'));
  for (let i = 0; i < n; i++)
    out.push(
      dot(opened ? -35 - i : 0, 221 + i * 34, 3.3, '#ab9b85') +
        dot(opened ? -35 - i : 0, 220 + i * 34, 2.4, '#f8f5ee'),
    );
  if (full || half) out.push(pair(line('M15 356l34-9-22-8M' + (w - 20) + ' 329l-13 17', '#b7aa9b', 1.8)));
  if (opened) out.push(line('M-27 238L-36 437M27 238L36 437', '#c2b9a5'));
  return out.join('');
}
const dir = new URL('../public/menswear/', import.meta.url);
await mkdir(dir, { recursive: true });
for (const [key, [, , , , skin, , bg]] of Object.entries(patterns)) {
  const gradient = (name, a, b, c) =>
    '<linearGradient id="' +
    name +
    '"><stop stop-color="' +
    a +
    '"/><stop stop-color="' +
    b +
    '" offset=".53"/><stop stop-color="' +
    c +
    '" offset="1"/></linearGradient>';
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 720 720"><defs>' +
    gradient('face', skin, '#e9ad85', skin) +
    gradient('cloth', '#e8e1d3', '#fffcf4', '#d9d0bf') +
    gradient('blue', '#294868', '#406080', '#284361') +
    gradient('slate', '#292f37', '#4b5055', '#2a2e35') +
    gradient('tan', '#967950', '#c7a57d', '#9e7d54') +
    '</defs>' +
    '<rect width="720" height="720" fill="' +
    bg +
    '"/><rect x="360" width="360" height="720" fill="#fff" opacity=".24"/>' +
    '<g transform="translate(180 8)">' +
    figure(key, false) +
    '</g><g transform="translate(540 8)">' +
    figure(key, true) +
    '</g></svg>';
  await sharp(Buffer.from(svg))
    .webp({ quality: 92 })
    .toFile(fileURLToPath(new URL(key.replace('_', '-') + '.webp', dir)));
}
