import { OFFER, labelFor, shades } from './pack-options.js';
import { shirtEntry, shirtTones } from './pack-entry.js';
import { workLook, palettes, tones } from './work-look.js';
import { flatLay, escapeText } from './pack-board.js';
import { observeOffer } from './lookbook.js';
import { studioEvent } from './events.js';

// 样卡只依赖已经选好的衣物。使用试搭页的第一套规则和图稿，不加载付费报告或个人照片。
export function outfitSample(recipe, tone, zh) {
  const entry = shirtEntry(recipe, tone, zh);
  if (!entry) return null;
  const { choices } = entry;
  const look = workLook(choices, zh);
  const top = shades.find(([key]) => key === tone);
  const [bottom, , , jacket] = palettes[tone];
  const item = labelFor('piece', choices.piece, zh);
  const title = zh
    ? top[2] + '襯衫配' + tones[bottom][1] + item
    : top[3] + ' shirt with ' + tones[bottom][2].toLowerCase() + ' ' + item.toLowerCase();
  const extras = zh ? tones[jacket][1] + '短外套、平底鞋' : tones[jacket][2] + ' jacket and flats';
  return {
    ...entry, title, extras, tip: recipe.tip || look.tips,
    art: flatLay(look, choices.top, top[1], 'resultoutfit'),
    colors: { shirtColor: top[1], fabric: look.base.hex },
  };
}

function markup(zh) {
  const t = (cn, en) => zh ? cn : en;
  const swatches = shirtTones.map(key => {
    const [, hex, cn, en] = shades.find(([id]) => id === key);
    return '<button type="button" data-shirt-tone="' + key + '" aria-pressed="false">' +
      '<i aria-hidden="true" style="--fabric:' + hex + '"></i>' + t(cn, en) + '</button>';
  }).join('');
  return '<section class="outfit-sample" aria-label="' + t('免費通勤穿搭樣卡', 'Free work outfit sample') + '">' +
    '<div class="os-layout"><div class="os-board"><div class="os-art" aria-hidden="true"></div>' +
    '<div class="os-colors" role="group" aria-label="' + t('換襯衫顏色', 'Change shirt color') + '">' +
    swatches + '</div></div>' +
    '<div class="os-copy"><div class="os-heading">' +
    '<h4>' + t('通勤穿搭', 'Work outfit') + '</h4><span>' + t('免費樣卡', 'Free sample') + '</span></div>' +
    '<div class="os-garments" aria-live="polite" aria-atomic="true"></div>' +
    '<p class="os-tip"></p>' +
    '<div class="os-offer"><p>' + t('通勤、週末、聚餐各一套，附替換單品和試穿檢查。', 'Get work, weekend and dinner outfits with swaps and fit checks.') + '</p>' +
    '<a data-result-pack referrerpolicy="no-referrer">' + t('自選三套穿搭', 'Customize 3 looks') +
    ' <span>US$' + OFFER.amount + '</span></a>' +
    '<small>' + t('可先免費調整。一次付費，適用稅額另計。', 'Edit free. Pay once, plus tax if applicable.') +
    '</small></div></div></div></section>';
}

// 新测算重新计数。原结果换色或从试衣间切换穿法时，保留色板且不重复记曝光。
export function createResultSample(zh, hooks = {}) {
  let tone = 'cream';
  const seen = new Set();
  let stopView, stopOffer;
  function once(name, hook) {
    if (seen.has(name)) return;
    seen.add(name);
    studioEvent(name);
    hook?.();
  }
  function detach() {
    stopView?.();
    stopOffer?.();
    stopView = stopOffer = undefined;
  }
  function clear() {
    detach();
    tone = 'cream';
    seen.clear();
  }
  /** @param {(colors: {shirtColor: string, fabric: string}) => void} [onColors] */
  function show(holder, recipe, onColors) {
    detach();
    const first = outfitSample(recipe, tone, zh);
    if (!first) { holder.replaceChildren(); return; }
    holder.innerHTML = markup(zh);
    const node = (selector) => holder.querySelector(selector);
    const link = node('[data-result-pack]');
    const options = node('.os-colors');
    const art = node('.os-art');
    function render(data) {
      art.innerHTML = data.art;
      node('.os-garments').innerHTML = '<strong>' + escapeText(data.title) + '</strong><span>' + escapeText(data.extras) + '</span>';
      node('.os-tip').textContent = data.tip;
      link.href = data.href;
      if (hooks.shape) link.dataset.planLink = data.href;
      for (const option of options.querySelectorAll('button'))
        option.setAttribute('aria-pressed', String(option.dataset.shirtTone === tone));
      hooks.onLink?.(data.href);
      onColors?.(data.colors);
    }
    render(first);
    options.addEventListener('click', event => {
      const next = event.target.closest('button[data-shirt-tone]')?.dataset.shirtTone;
      if (!next || next === tone) return;
      const data = outfitSample(recipe, next, zh);
      if (!data) return;
      tone = next;
      render(data);
      once('result_outfit_recolor');
    });
    link.addEventListener('click', () => {
      studioEvent('result_pack_intent');
      hooks.onOpen?.();
    });
    // 以图稿和实际按钮分别计时。按钮只代表进入自选页，不等于结账或实付。
    const header = holder.ownerDocument.querySelector('header.site');
    const inset = header?.getBoundingClientRect().height || 0;
    try {
      if (!seen.has('result_outfit_view'))
        stopView = observeOffer(art, 'result_outfit_view', name => once(name), inset);
      if (!seen.has('result_pack_view'))
        stopOffer = observeOffer(link, 'result_pack_view', name => once(name, hooks.onOffer), inset);
    } catch {
      detach(); // 浏览器禁用可见性统计时，仍能查看结果、切换颜色及继续试搭。
    }
  }
  return { show, clear };
}
