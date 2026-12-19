// 每列都要能讀懂，不能默默忽略錯行、換單位、加倍平量或把衣服當成身體。
export const measures = ['chest', 'waist', 'hips'];
export const modes = ['body', 'flat', 'garment'];
export const selectedKeys = { top: ['chest'], pants: ['waist', 'hips'], dress: measures };
const sizeToken =
  /^(?:[2-9]?X{0,5}[SL]|M|[1-8]X|OS|F|ONE|均碼|均码|FREE|\d{1,3}(?:\.\d)?[A-Z]?|(?:EU|UK|US)\d{1,3})$/i;
const fieldNames = [
  /^(胸[圍围寬宽]?|上胸[圍围]?|bust|chest)$/i,
  /^(腰[圍围寬宽]?|waist)$/i,
  /^(臀[圍围寬宽]?|坐[圍围]?|hips?|seat)$/i,
];
export const sampleTable = (zh) =>
  (zh ? '尺碼 胸圍 腰圍 臀圍' : 'Size Chest Waist Hips') +
  '\nS 80-85 60-65 86-91\nM 86-91 66-71 92-97\nL 92-97 72-77 98-103\nXL 98-103 78-83 104-109';

const normalized = (s) =>
  String(s)
    .normalize('NFKC')
    .trim()
    .replace(/[—–−~至﹣ー]/g, '-')
    .replace(/(\d)\s*(?:-|to)\s*(?=\d)/gi, '$1-')
    .replace(/[丨|;]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
function numberToken(token) {
  const nums = token.match(/^(\d{1,3}(?:\.\d{1,2})?)(?:-(\d{1,3}(?:\.\d{1,2})?))?$/);
  if (!nums) return null;
  const lo = Number(nums[1]),
    hi = Number(nums[2] ?? nums[1]);
  return lo > 0 && lo <= hi && hi <= 999 ? [lo, hi] : null;
}
const fieldKey = (word) => measures[fieldNames.findIndex((re) => re.test(word))] || 'skip';
const headerName = /^(?:size|sizes|label|尺碼|尺码|尺寸|大小|碼數|码数|號型|号型)$/i;
// 不少商家將尺碼橫放在頂端。先轉成逐碼一行，不修補缺值。
function verticalChart(raw) {
  const lines = raw.split(/\r?\n/).map(normalized).filter(Boolean);
  if (lines.length < 2 || lines.length > 9) return null;
  const [name, ...labels] = lines[0].split(/\s+/);
  if (!headerName.test(name) || !labels.length || !labels.every((x) => sizeToken.test(x))) return null;
  const fields = lines.slice(1).map((s) => s.split(/\s+/));
  if (!fields.every((row) => row.length === labels.length + 1 && /^[\p{L}()]+$/u.test(row[0]))) return null;
  return [
    'Size ' + fields.map((r) => r[0]).join(' '),
    ...labels.map((label, i) => label + ' ' + fields.map((r) => r[i + 1]).join(' ')),
  ].join('\n');
}
export function parseTable(raw) {
  if (!raw?.trim()) return { error: 'empty' };
  if (raw.length > 6000) return { error: 'long' };
  const rows = [],
    seen = new Set();
  let header = [],
    width = 0,
    unit = '',
    hint = '',
    index = 0;
  const rotated = verticalChart(raw);
  const lines = (rotated || raw).split(/\r?\n/);
  for (const original of lines) {
    index++;
    const fail = (error) => ({ error, line: index });
    let line = normalized(original);
    if (!line) continue;
    if (line.length > 220 || rows.length >= 40) return fail('long');
    // 支援標準逗號分隔。小數請用小數點，避免與分隔符混淆。
    if (line.includes(',')) {
      if (/\d,\d/.test(line) && /[0-9]\s+[0-9]/.test(line)) return fail('decimal');
      line = line.replace(/\s*,\s*/g, ' ');
    }
    line = line.replace(/(\d)(in(?:ch(?:es)?)?)\b/gi, '$1 $2');
    const cm = /(?:cm\b|公分|厘米)/i,
      inch = /(?:\binch(?:es)?\b|\bin\b|英[吋寸]|吋|["″])/i;
    const isCM = cm.test(line),
      isIn = inch.test(line);
    if ((isCM && isIn) || (isCM && unit === 'in') || (isIn && unit === 'cm')) return fail('units');
    if (isCM || isIn) unit = isCM ? 'cm' : 'in';
    if (/平[量鋪铺]|寬|宽|laid flat|flat width|pit to pit/i.test(line)) hint = 'flat';
    else if (!hint && /成衣|實量|实量|\bgarment\b/i.test(line)) hint = 'garment';
    else if (!hint && /淨身|净身|身體|身体|\bbody\b/i.test(line)) hint = 'body';
    line = line
      .replace(/(?:cm\b|\binch(?:es)?\b|\bin\b|英[吋寸]|吋|公分|厘米|["″]|\(\s*\))/gi, ' ')
      .replace(/[()]/g, ' ')
      .trim();
    if (!line) continue;
    if (
      !rows.length &&
      /^(?:平量|平鋪|平铺|成衣|淨身|身體|身体|body|garment|laid flat|flat width)(?:尺寸|尺碼| measurements)?$/i.test(
        line,
      )
    )
      continue;
    const tokens = line.split(/\s+/);
    const label = tokens.shift().toUpperCase();
    if (!rows.length && !header.length && headerName.test(label)) {
      if (!tokens.length || tokens.length > 8) return fail('columns');
      header = tokens;
      width = header.length;
      continue;
    }
    if (!sizeToken.test(label) || header.some((x) => sizeToken.test(x))) return fail('label');
    if (seen.has(label)) return fail('duplicate');
    seen.add(label);
    if (!width) width = tokens.length;
    if (!width || width > 8 || tokens.length !== width) return fail('columns');
    const cells = tokens.map(numberToken);
    if (cells.some((c) => !c)) return fail('value');
    rows.push({ label, cells });
  }
  if (!rows.length) return { error: 'empty' };
  const keys = header.length ? header.map(fieldKey) : Array(width).fill('skip');
  return { rows, width, header, unit, hint, keys, rotated: Boolean(rotated) };
}

export function toCM(v, unit) {
  return Math.round(v * (unit === 'in' ? 2.54 : 1) * 10000) / 10000;
}
export function fitSizes(table, { map, target, mode, chartUnit, inputUnit, kind }) {
  if (!table?.rows?.length || table.error) return { error: 'empty' };
  if (!modes.includes(mode) || !Object.hasOwn(selectedKeys, kind)) return { error: 'mode' };
  if (
    !['cm', 'in'].includes(chartUnit) ||
    !['cm', 'in'].includes(inputUnit) ||
    (table.unit && chartUnit !== table.unit)
  )
    return { error: 'units' };
  if (table.hint && table.hint !== mode) return { error: 'conflict' };
  if (map.length !== table.width) return { error: 'mapping' };
  const chosen = map.filter((k) => k !== 'skip');
  if (!chosen.length || chosen.some((k) => !measures.includes(k)) || new Set(chosen).size !== chosen.length)
    return { error: 'mapping' };
  const relevant = selectedKeys[kind];
  const usable = relevant.filter((k) => chosen.includes(k) && String(target[k] ?? '').trim() !== '');
  if (!usable.length) return { error: 'missing' };
  const limits = mode === 'flat' ? [10, 165] : [20, 330];
  const valid = (v) => v >= limits[0] && v <= limits[1];
  const values = {};
  for (const key of usable) {
    if (!/^\d{1,3}(?:\.\d{1,2})?$/.test(String(target[key]).trim())) return { error: 'input' };
    values[key] = toCM(Number(target[key]), inputUnit);
    if (!valid(values[key])) return { error: 'input' };
  }
  const rows = [];
  for (const row of table.rows) {
    const details = [];
    for (const key of usable) {
      const [lo, hi] = row.cells[map.indexOf(key)].map((x) => toCM(x, chartUnit));
      if (!valid(lo) || !valid(hi)) return { error: 'scale' };
      const value = values[key];
      const delta = value < lo ? lo - value : value > hi ? hi - value : 0;
      details.push({ key, value, lo, hi, delta, center: Math.abs((lo + hi) / 2 - value) });
    }
    // 先選最大偏差最小的一列，再比總偏差與區間中心距離，絕不依字母推測尺碼順序。
    rows.push({
      label: row.label,
      details,
      worst: Math.max(...details.map((d) => Math.abs(d.delta))),
      gap: details.reduce((a, d) => a + Math.abs(d.delta), 0),
      center: details.reduce((a, d) => a + d.center, 0),
    });
  }
  rows.sort((a, b) => a.worst - b.worst || a.gap - b.gap || a.center - b.center);
  const outside = usable.filter(
    (k, i) => rows.every((r) => r.details[i].delta > 0) || rows.every((r) => r.details[i].delta < 0),
  );
  const matched = rows.filter((r) => r.worst === 0).length;
  const exact = rows[0].worst === 0;
  const status = outside.length ? 'outside' : matched > 1 ? 'overlap' : exact ? 'fit' : 'between';
  return {
    status,
    rows,
    matched,
    outside,
    used: usable,
    missing: relevant.filter((k) => !usable.includes(k)),
    mode,
    inputUnit,
  };
}
