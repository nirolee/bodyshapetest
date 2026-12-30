import { fashion } from './figure.js';
import { buildLookbook } from './outfits.js';
import { studioEvent as track } from './events.js';

// 全部文字來自本站的雙語規則。圖片只用繪圖函式的 SVG，永遠不加入相片、檔名或測量值。
const copy = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );
const cardCSS = [
  'body{margin:auto;padding:20px;max-width:1040px;background:#fcfaf5;color:#153b31;font:16px/1.55 system-ui,sans-serif}',
  '.book-outfits{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:15px}article{border-top:1px solid #b5c4ba;padding-top:12px;break-inside:avoid}',
  'h1,h2,h3{font-family:Georgia,serif;line-height:1.25}h3{font-size:20px}svg{display:block;height:260px;width:100%}',
  'figure{margin:0;background:#eee9dd;padding:12px}small,strong,.book-time{font-weight:bold}li{margin-top:5px}.book-swap{color:#813b29}',
  '@media screen and (max-width:670px){.book-outfits{display:block}article{margin-bottom:24px}}',
  '@media print{body{font-size:10pt;padding:0}h1{font-size:18pt}h3{font-size:13pt}svg{height:190px}.book-outfits{gap:12pt}}',
].join('');
export function offlineBook({ zh, title, summary, cards, checks }) {
  return (
    '<!doctype html><html lang="' +
    (zh ? 'zh-Hant' : 'en') +
    '"><head><meta charset="utf-8">' +
    '<meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">' +
    '<title>' +
    copy(title) +
    '</title><style>' +
    cardCSS +
    '</style></head><body><strong>BodyShapeTest</strong>' +
    '<h1>' +
    copy(title) +
    '</h1><p>' +
    copy(summary) +
    '</p><div class="book-outfits">' +
    cards +
    '</div>' +
    checks +
    '</body></html>'
  );
}
export function observeOffer(offer, eventName = 'pack_offer_view', onView = track, topInset = 0) {
  if (typeof window.IntersectionObserver !== 'function') return;
  let visible = false,
    timer = 0,
    done = false;
  const stop = () => {
    if (done) return;
    done = true;
    clearTimeout(timer);
    watch.disconnect();
    offer.ownerDocument.removeEventListener('visibilitychange', refresh);
  };
  const refresh = () => {
    clearTimeout(timer);
    if (done || !visible || document.hidden) return;
    timer = setTimeout(() => {
      if (done || !visible || document.hidden || !offer.getClientRects().length) return;
      stop();
      onView(eventName);
    }, 1000);
  };
  const watch = new IntersectionObserver(
    (entries) => {
      const entry = entries[entries.length - 1];
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.5;
      refresh();
    },
    { threshold: [0, 0.5], rootMargin: '-' + Math.ceil(topInset) + 'px 0px 0px 0px' },
  );
  watch.observe(offer);
  offer.ownerDocument.addEventListener('visibilitychange', refresh);
  return stop;
}
export function initLookbook(host, state) {
  const at = (id) => host.querySelector('#look-' + id);
  if (!at('preview')) return () => {};
  const { zh } = state;
  const t = (cn, en) => (zh ? cn : en);
  let download = '',
    opened = false;
  const preview = at('preview');
  const render = () => {
    const { piece, mens, fabric } = state;
    const owned = new Set([...at('closet').querySelectorAll('input:checked')].map((input) => input.value));
    const { bottom, context, looks, checks, noBuy } = buildLookbook(state, owned);
    const art = (look, i, group) => fashion(piece, look.how, { ...look.opts, mens, fabric, id: group + i });
    const title = t(bottom + ' · 一件三穿', bottom + ' · three ways');
    at('title').textContent = title;
    at('mini').innerHTML = looks.map((look, i) => '<div>' + art(look, i, 'mini') + '</div>').join('');
    if (at('details').hidden) return;
    const pair = ['denim', 'wide', mens ? 'chinos' : 'skirt'][piece];
    const aim = ['waist', 'back', 'loose'][state.aim];
    at('pack').hash = 'choose=' + pair + '.' + aim;
    at('heading').textContent = title;
    at('context').textContent = context;
    const cards = looks
      .map(
        (look, i) =>
          '<article><figure><span class="book-time">0' +
          (i + 1) +
          ' / ' +
          copy(look.time) +
          '</span>' +
          art(look, i, 'outfit') +
          '</figure><h3>' +
          copy(look.name) +
          '</h3><p class="book-wear">' +
          [bottom, ...look.wear].map(copy).join(' · ') +
          '</p><p>' +
          copy(look.steps) +
          '</p><p class="book-swap"><strong>' +
          t('替換方式', 'Swap') +
          ' · </strong>' +
          copy(look.swap) +
          '</p></article>',
      )
      .join('');
    const list =
      '<div><h3>' +
      t('穿好後，試這三個動作', 'Three quick fit checks') +
      '</h3><ol>' +
      checks.map((v) => '<li>' + copy(v) + '</li>').join('') +
      '</ol></div>' +
      '<div><h3>' +
      t('先別急著買', 'Try this before buying') +
      '</h3><p>' +
      copy(noBuy) +
      '</p></div>';
    at('cards').innerHTML = cards;
    at('checks').innerHTML = list;
    download = offlineBook({ zh, title, summary: context, cards, checks: list });
  };
  preview.addEventListener('click', () => {
    const expand = at('details').hidden;
    at('details').hidden = !expand;
    preview.setAttribute('aria-expanded', String(expand));
    preview.textContent = expand
      ? t('收起三套穿搭 ↑', 'Hide outfits ↑')
      : t('免費看三套穿搭 →', 'See my three looks →');
    if (!expand) return;
    render();
    at('heading').focus({ preventScroll: true });
    at('details').scrollIntoView({ block: 'start' });
    if (!opened) {
      opened = true;
      observeOffer(at('price'));
      track('lookbook_preview');
    }
  });
  at('closet').addEventListener('change', () => {
    render();
    track('lookbook_swap');
  });
  at('save').addEventListener('click', () => {
    if (!download) return;
    const blob = new Blob([download], { type: 'text/html;charset=utf-8' });
    const link = document.createElement('a');
    link.download = 'BodyShapeTest-3-looks.html';
    link.href = URL.createObjectURL(blob);
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    track('lookbook_download');
  });
  at('pack').addEventListener('click', () => track('pack_offer_open'));
  render();
  return render;
}
