// 使用固定圖形和受限的色碼。自選上衣會在 HTML 渲染後以本機產生的 PNG 取代示意圖。
const swatch = (s) => (/^#[0-9a-f]{6}$/i.test(s) ? s : '#63574a');
export const escapeText = (v) =>
  String(v).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
export function flatLay(plan, top, tone, id) {
  if (!/^[a-z][a-z0-9]{0,35}$/.test(id)) throw Error('Invalid illustration');
  const skirt = plan.kind === 'skirt',
    wide = plan.kind === 'wide',
    denim = plan.kind === 'denim';
  const accent = swatch(plan.accent.hex),
    bottom = swatch(plan.base.hex),
    cloth = swatch(tone);
  const pocket = denim ? 'M13 16Q22 49 48 46M119 16Q114 49 82 46' : 'M13 46L31 16M120 46L101 16';
  const hem = skirt
    ? 'M10 4H122L143 216Q69 239-11 216Z'
    : wide
      ? 'M10 4H122L136 242H72L65 91L59 242H-4Z'
      : 'M10 4H122Q133 94 118 242H78L65 87L55 242H14Q-1 91 10 4Z';
  const knit = top === 'knit',
    shirt = top === 'shirt';
  const cut = shirt
    ? 'M65 21L20 40L0 170L31 176L46 91L42 191Q103 215 166 191L162 91L177 176L208 170L188 40L143 21Q104 61 65 21Z'
    : knit
      ? 'M60 22L12 47L2 171L31 174L45 85L44 197H163L162 85L177 174L206 171L196 47L148 22Q103 45 60 22Z'
      : 'M65 21L19 40L0 103L32 115L46 86L42 199Q105 209 166 199L162 86L176 115L208 103L189 40L143 21Q104 61 65 21Z';
  const shoe = (x, y, rotate) =>
    '<g transform="translate(' +
    x +
    ' ' +
    y +
    ') rotate(' +
    rotate +
    ')"><path fill="' +
    (plan.casual ? '#faf7ed' : '#544436') +
    '" d="M2 16C0-1 32-9 34 13L37 60C38 85 8 83 7 68Z"/>' +
    (plan.casual
      ? '<path d="M9 26L29 24M10 32L30 30M11 38L31 36M11 44L32 42M9 16Q17 20 31 13" stroke="#b2ac9b" fill="none" stroke-width="2"/><ellipse cx="22" cy="59" rx="10" ry="12" fill="#d5c9ad"/>'
      : '<path fill="#bda27d" d="M8 25Q21 30 31 22L32 61Q22 82 11 62Z"/>') +
    '</g>';
  const bag = plan.coat
    ? '<path d="M61 18L24 37L0 132L21 138L38 79V170H157V79L175 138L197 132L172 37L134 18Z" fill="' +
      accent +
      '"/><path d="M62 19L54 51L67 50L58 62L99 125L137 62L125 50L141 51L133 19L100 115Z" fill="#fff" opacity=".25"/><path d="M99 125V171M47 128H76M118 128H147" stroke="#31251d" opacity=".65"/><circle cx="106" cy="133" r="3" fill="#dfbd80"/>'
    : plan.bag === 'clutch'
      ? '<rect x="8" y="55" width="185" height="110" rx="14" fill="' +
        accent +
        '"/><path d="M8 68L101 133L193 68V90L103 146L8 90Z" fill="#201014" opacity=".18"/><rect x="90" y="118" width="24" height="13" rx="4" fill="#d5b675"/>'
      : plan.bag === 'crossbody'
        ? '<path d="M25 105Q32 23 150 6Q195 4 176 117" stroke="' +
          accent +
          '" stroke-width="9" fill="none"/><rect x="7" y="72" width="183" height="107" rx="32" fill="' +
          accent +
          '"/><path d="M23 106H176V117H23Z" fill="#392912" opacity=".28"/><path d="M35 106H58V136H35Z" fill="#bc9b62"/>'
        : '<path d="M53 84Q99-28 142 84" stroke="' +
          accent +
          '" stroke-width="10" fill="none"/><path d="M26 68H175L188 165Q100 182 12 165Z" fill="' +
          accent +
          '"/><path d="M27 75Q99 130 174 75V94Q97 141 27 94Z" fill="#332816" opacity=".25"/><rect x="90" y="100" width="20" height="15" rx="3" fill="#d0a15d"/>';
  return (
    '<svg class="pack-board" viewBox="0 0 422 332" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' +
    '<defs><linearGradient id="' +
    id +
    '"><stop stop-color="#14201b" stop-opacity=".14"/><stop offset=".3" stop-color="#fff" stop-opacity=".15"/><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#14201b" stop-opacity=".16"/></linearGradient></defs>' +
    '<rect width="422" height="332" fill="#eee9df"/><ellipse cx="120" cy="116" rx="155" ry="136" fill="#fff" opacity=".30"/>' +
    '<g transform="translate(267 32) rotate(5 65 116)" stroke="#1d2a263a" stroke-width="1.3"><path fill="' +
    bottom +
    '" d="' +
    hem +
    '"/><path fill="url(#' +
    id +
    ')" d="' +
    hem +
    '"/><path fill="none" d="M10 16H122M36 4V19M95 4V19M66 16V65L59 70' +
    pocket +
    '"/><circle cx="66" cy="10" r="3" fill="#9d7c51"/>' +
    (skirt
      ? '<path fill="none" d="M44 21L26 214M87 21L110 214M66 18V219"/>'
      : '<path fill="none" d="M31 53L31 235M101 53L101 235"/>') +
    '</g>' +
    '<g data-sketch="" transform="translate(25 5) rotate(-6 104 102)" stroke="#252f2c26" stroke-width="1.4"><path fill="' +
    cloth +
    '" d="' +
    cut +
    '"/><path fill="url(#' +
    id +
    ')" d="' +
    cut +
    '"/>' +
    (shirt
      ? '<path fill="' +
        cloth +
        '" d="M61 21L76 8L104 38L132 8L147 21L133 58L104 38L75 58Z"/><path d="M104 39V202M111 46V201M2 156L33 162M175 162L206 156" stroke="#192f274d"/>' +
        [66, 89, 112, 135, 158, 181]
          .map((y) => '<circle cx="107" cy="' + y + '" r="2.6" fill="#eee3cc"/>')
          .join('')
      : '<path d="M62 21Q103 73 146 21" fill="none" stroke="#2222" stroke-width="7"/>' +
        (knit
          ? '<path d="M49 181H158" stroke="#2222" stroke-width="15"/>'
          : '<path d="M117 73H151V105L135 113L117 105Z" fill="#ffffff16"/>')) +
    '</g>' +
    '<g transform="translate(28 222) scale(.56) rotate(5 100 90)" stroke="#241c1226">' +
    bag +
    '</g>' +
    '<g stroke="#493e2c42">' +
    shoe(160, 236, -15) +
    shoe(207, 232, -8) +
    '</g></svg>'
  );
}
export function replaceTop(container, png) {
  if (!png || !/^data:image\/png;base64,[a-zA-Z0-9+/=]+$/.test(png)) return;
  for (const g of container.querySelectorAll('svg [data-sketch]')) {
    const img = document.createElementNS('http://www.w3.org/2000/svg', 'image');
    img.setAttribute('href', png);
    img.setAttribute('width', '210');
    img.setAttribute('height', '208');
    img.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    g.replaceChildren(img);
  }
}
export function renderPlan(plan, prefix = 'look') {
  const zh = plan.lang === 'zh',
    t = (cn, en) => (zh ? cn : en),
    esc = escapeText;
  return plan.plans
    .map(
      (row, i) =>
        '<article class="pack-look"><div class="pack-art">' +
        flatLay(row, plan.choices.top, plan.topHex, prefix + i) +
        '<div class="pack-swatches">' +
        row.colors
          .map((c) => '<span><i style="background:' + swatch(c.hex) + '"></i>' + esc(c.name) + '</span>')
          .join('') +
        '</div></div>' +
        '<div class="pack-notes"><div class="pack-kicker">0' +
        (i + 1) +
        '　/　' +
        esc(row.when) +
        '</div><h3>' +
        esc(row.headline) +
        '</h3>' +
        '<p class="pack-pieces">' +
        [plan.topName, row.bottom, row.shoe, row.accessory].map(esc).join(' · ') +
        '</p>' +
        '<p>' +
        esc(row.why) +
        '</p><ol>' +
        row.steps.map((tip) => '<li>' + esc(tip) + '</li>').join('') +
        '</ol>' +
        '<p class="pack-swap"><b>' +
        t('少了一件？', 'Need a swap?') +
        '</b> ' +
        esc(row.swap) +
        '</p>' +
        '<p class="pack-fit"><b>' +
        t('穿好後試試', 'Fit check') +
        '</b>　' +
        esc(row.fit) +
        '</p></div></article>',
    )
    .join('');
}
