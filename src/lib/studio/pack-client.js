import { workLook } from './work-look.js';
import { focusLabel } from './style-focus.js';
import { OFFER, samplePack, readChoices, labelFor, shades, nearestShade } from './pack-options.js';
import { flatLay, renderPlan, replaceTop } from './pack-board.js';
import { readLocalImage } from './local-image.js';
import { storedTops } from './wardrobe.js';
import { removeBackground } from './try-art.js';
import reportCss from '../../styles/pack-report.css?raw';

const ledger = 'body-pack-orders-v1',
  imageSlot = 'body-pack-garment-v1';
const validCode = (value) => typeof value === 'string' && /^[0-9a-f]{64}$/.test(value);
const newCode = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) => b.toString(16).padStart(2, '0')).join('');
function list() {
  try {
    const rows = JSON.parse(localStorage.getItem(ledger) || '[]');
    return rows.filter((r) => validCode(r?.key) && Number.isSafeInteger(r.time));
  } catch {
    return [];
  }
}
function remember(entry) {
  try {
    const all = list().filter((row) => row.key !== entry.key);
    all.unshift(entry);
    localStorage.setItem(ledger, JSON.stringify(all));
    return list().some((row) => row.key === entry.key);
  } catch {
    return false;
  }
}
function keepImage(key, png) {
  try {
    if (!png) return;
    sessionStorage.setItem(imageSlot, JSON.stringify({ tag: key.slice(-12), png }));
  } catch {
    /* 跨頁暫存已停用時仍可手動補圖 */
  }
}
function pickImage(key) {
  try {
    const v = JSON.parse(sessionStorage.getItem(imageSlot) || '{}');
    return v.tag === key.slice(-12) ? v.png : null;
  } catch {
    return null;
  }
}
function forgetImage(key) {
  try {
    if (pickImage(key)) sessionStorage.removeItem(imageSlot);
  } catch {
    /* 不影響取件 */
  }
}
async function request(action, body) {
  try {
    const resp = await fetch('/api/style/' + action, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'omit',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: AbortSignal.timeout(action === 'checkout' ? 21000 : 11000),
    });
    const r = await resp.json();
    if (
      !r ||
      typeof r.state !== 'string' ||
      (!resp.ok && !['pending', 'missing', 'reversed', 'expired', 'limited', 'paid'].includes(r.state))
    )
      throw Error();
    return r;
  } catch {
    return { state: 'unavailable' };
  }
}
function visitWaffo(value) {
  if (
    typeof value !== 'string' ||
    !/^https:\/\/(pancake\.waffo\.ai\/store|checkout\.waffo\.ai)\/[a-z0-9-]+\/checkout\/cs_[a-zA-Z0-9_-]+$/.test(
      value,
    )
  )
    return false;
  location.assign(value);
  return true;
}
function saveFile(markup, zh) {
  const en = 'Three personal outfit cards',
    cn = '我的三套穿搭';
  const html =
    '<!doctype html><html lang="' +
    (zh ? 'zh-Hant' : 'en') +
    '"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' +
    (zh ? cn : en) +
    '</title><style>' +
    reportCss +
    '</style></head><body class="pack-offline"><main class="pack-sheet"><h1>' +
    (zh ? cn : en) +
    '</h1>' +
    markup +
    '<p>BodyShapeTest · bodyshapetest.org</p></main></body></html>';
  const link = document.createElement('a');
  link.download = 'BodyShapeTest-outfit-cards.html';
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  link.href = url;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
async function processTop(file, closet = false) {
  const source = await readLocalImage(file, 500);
  const cut = closet ? { canvas: source } : removeBackground(source, 36);
  const { canvas } = cut,
    w = canvas.width,
    h = canvas.height;
  const area = canvas
    .getContext('2d')
    .getImageData(
      Math.floor(w * 0.28),
      Math.floor(h * 0.32),
      Math.max(1, Math.floor(w * 0.44)),
      Math.max(1, Math.floor(h * 0.36)),
    );
  return { png: canvas.toDataURL('image/png'), tone: nearestShade(area.data), warning: cut.warning };
}
export function startPack() {
  const host = document.getElementById('style-pack');
  if (!host) return;
  const lang = host.dataset.lang,
    zh = lang === 'zh',
    t = (cn, en) => (zh ? cn : en);
  const el = (id) => host.querySelector('#sp-' + id);
  const display = (id, show) => {
    el(id).hidden = !show;
  };
  const write = (id, msg) => {
    el(id).textContent = msg;
  };
  const jump = (id) => host.querySelector('#' + id).scrollIntoView({ block: 'start' });
  const sample = host.querySelector('#sample');
  const locationTag = location.hash;
  const actions = host.querySelectorAll('[data-occasion]');
  for (const btn of actions)
    btn.addEventListener('click', () => {
      for (const b of actions) b.setAttribute('aria-pressed', String(b === btn));
      for (const fig of host.querySelectorAll('[data-scene]'))
        fig.hidden = fig.dataset.scene !== btn.dataset.occasion;
    });
  for (const link of [el('open'), el('bill-sample')]) {
    link.addEventListener('click', () => {
      sample.open = true;
    });
  }
  if (locationTag === '#sample') sample.open = true;
  let choices = { ...samplePack },
    topPng = null,
    topLoading = false,
    topVersion = 0,
    checkoutBusy = false,
    active = false;
  let selected = null,
    currentPack = null,
    reportImg = null,
    poll,
    revision = 0;
  const choicesBox = el('choices');
  function syncChoices() {
    for (const input of choicesBox.querySelectorAll('input'))
      input.checked = (input.name === 'focus' ? choices.focus || 'auto' : choices[input.name]) === input.value;
    const shade = shades.find(([id]) => id === choices.tone)[1];
    const entry = workLook(choices,zh);
    write('pieces',entry.pieces);
    write('tip',entry.tips);
    el('easel').innerHTML = flatLay(entry, choices.top, shade, 'tryon');
    replaceTop(el('easel'), topPng);
    const label = (k) => labelFor(k, choices[k], zh);
    write('picked', [label('tone') + (zh ? '' : ' ') + label('top'), label('piece'), label('aim')].join(' · '));
    write('tone-name', label('tone'));
    write(
      'summary',
      [
        label('tone') + (zh ? '' : ' ') + label('top'),
        label('piece'),
        label('aim'),
        label('layer'),
        label('shoes'),
        focusLabel(choices.focus || 'auto',zh),
      ].join(' · '),
    );
    display('clear', Boolean(topPng));
    write('error', '');
  }
  function toggleBusy() {
    el('buy').disabled = topLoading || checkoutBusy;
    for (const button of choicesBox.querySelectorAll('input')) button.disabled = checkoutBusy;
    el('upload').disabled = el('clear').disabled = el('closet').disabled = checkoutBusy;
    el('resume').disabled = checkoutBusy;
  }
  choicesBox.addEventListener('change', (e) => {
    const next = readChoices({ ...choices, [e.target.name]: e.target.value });
    if (!next) return;
    choices = next;
    syncChoices();
  });
  const issue = t(
    '這張照片無法使用，請試試 20 MB 以內的 JPG 或 PNG。',
    'Try a different JPG or PNG under 20 MB.',
  );
  async function chooseTop(file, saved) {
    if (!file || checkoutBusy) return;
    const version = ++topVersion;
    topLoading = true;
    toggleBusy();
    write('image-note', t('正在本機處理…', 'Preparing your photo on this device…'));
    try {
      const top = await processTop(file, saved);
      if (version !== topVersion) return;
      topPng = top.png;
      if (top.tone) choices.tone = top.tone;
      write(
        'image-note',
        top.warning || !top.tone
          ? t(
              '請檢查圖片與主色。背景太雜時可改用插圖。',
              'Check the cutout and color. Switch to an illustration if the background is busy.',
            )
          : t('已放上你的上衣，請確認款式和顏色。', 'Your top is in place. Check the style and color.'),
      );
      syncChoices();
      display('tops', false);
    } catch {
      if (version === topVersion) write('image-note', issue);
    } finally {
      if (version === topVersion) {
        topLoading = false;
        toggleBusy();
      }
    }
  }
  el('upload').onclick = () => el('file').click();
  el('file').onchange = (e) => {
    chooseTop(e.target.files?.[0], false);
    e.target.value = '';
  };
  el('clear').onclick = () => {
    topVersion++;
    topLoading = false;
    topPng = null;
    toggleBusy();
    syncChoices();
    write('image-note', '');
  };
  let wardrobeUrls = [];
  function dropWardrobe() {
    for (const url of wardrobeUrls) URL.revokeObjectURL(url);
    wardrobeUrls = [];
    el('tops').replaceChildren();
    display('tops', false);
  }
  el('closet').onclick = async () => {
    if (!el('tops').hidden) {
      dropWardrobe();
      return;
    }
    dropWardrobe();
    try {
      const items = await storedTops();
      write(
        'image-note',
        items.length
          ? t('選一件上衣。', 'Choose a saved top.')
          : t(
              '衣櫥還是空的。可以在試穿頁先存一件，或在這裡選照片。',
              'Your wardrobe is empty. Save a top in the fitting room or pick a photo here.',
            ),
      );
      items.forEach(({ png }, i) => {
        const b = document.createElement('button'),
          img = new Image();
        b.type = 'button';
        img.alt = t('已儲存上衣 ', 'Saved top ') + (i + 1);
        img.src = URL.createObjectURL(png);
        wardrobeUrls.push(img.src);
        b.append(img);
        b.onclick = () => {
          chooseTop(png, true);
          dropWardrobe();
        };
        el('tops').append(b);
      });
      display('tops', !!items.length);
    } catch {
      write(
        'image-note',
        t(
          '這裡無法讀取衣櫥，請選圖或選插圖。',
          'Wardrobe storage is unavailable. Choose a photo or use an illustration.',
        ),
      );
    }
  };

  const delivery = host.querySelector('#delivery');
  function historyButtons() {
    const box = el('history'),
      rows = list();
    box.replaceChildren();
    for (const row of rows) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'sp-link';
      const date = new Date(row.time).toLocaleDateString(zh ? 'zh-TW' : 'en', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
      b.textContent =
        date + ' · …' + row.key.slice(-6) + (row.state === 'paid' ? t('　已購買', ' · Paid') : '');
      b.onclick = () => check(row.key, true);
      box.append(b);
    }
    display('forget', !!rows.length);
  }
  const rememberState = (key, state, pack) => {
    const old = list().find((r) => r.key === key);
    if (!old && !pack) return;
    remember({
      key,
      time: old?.time || Date.now(),
      state,
      choices: pack?.choices || old?.choices,
      lang: old?.lang || lang,
    });
    historyButtons();
  };
  function drawReport() {
    if (!currentPack) return;
    el('cards').innerHTML = renderPlan(currentPack, 'mine');
    replaceTop(el('cards'), reportImg);
    display('remove-back', !!reportImg);
  }
  const help = t(
    '如果已付款，請先重新查詢，不要再付一次。',
    'If you paid, check again before making another payment.',
  );
  const messages = {
    pending: t('還在等付款確認。', 'Waiting for payment confirmation. ') + help,
    paid: t(
      '付款已確認。請下載三張卡片，並保存私人取件碼。',
      'Payment confirmed. Download all three cards and save your private code.',
    ),
    reversed: t(
      '這筆訂單已退款或款項有爭議，已停止線上取件。若有疑問請聯絡我們。',
      'Access is paused after a refund or payment dispute. Contact support if you need help.',
    ),
    expired: t('這次結帳已過期。', 'This checkout has expired. ') + help,
    missing:
      t('找不到這筆訂單，請確認取件碼。', 'We could not find this order. Check the access code. ') + help,
    limited: t('查詢次數過多，請稍後再試。', 'Too many attempts. Try again later. ') + help,
    unavailable: t('目前無法確認訂單。', 'We could not check this order. ') + help,
  };
  function showStatus(state) {
    for (const id of ['download', 'image', 'print', 'add-back', 'file-note']) display(id, state === 'paid');
    display('remove-back', state === 'paid' && !!reportImg);
    display('again', ['pending', 'unavailable', 'expired', 'limited', 'missing'].includes(state));
    display('resume', active && state === 'pending');
    display('code', state !== 'missing');
    write('state', messages[state] || messages.unavailable);
    if (state !== 'paid') {
      currentPack = null;
      reportImg = null;
      el('cards').replaceChildren();
    }
  }
  async function check(key, focus = false, attempt = 0) {
    if (!validCode(key)) return;
    const current = ++revision;
    clearTimeout(poll);
    selected = key;
    delivery.hidden = false;
    if (focus) {
      showStatus('checking');
      write('state', t('正在查詢付款狀態…', 'Checking your payment…'));
      write('receipt-note', '');
      el('result-name').focus({ preventScroll: true });
      jump('delivery');
    }
    const r = await request('status', { key, lang });
    if (current !== revision) return;
    let state = Object.hasOwn(messages, r.state) ? r.state : 'unavailable';
    if (state === 'paid') {
      if (r.plan?.plans?.length !== 3 || !readChoices(r.plan.choices)) {
        state = 'unavailable';
      } else {
        currentPack = r.plan;
        reportImg = pickImage(key);
        try {
          drawReport();
        } catch {
          state = 'unavailable';
        }
      }
    }
    if (['paid', 'pending', 'reversed', 'expired'].includes(state))
      rememberState(key, state, state === 'paid' ? r.plan : null);
    showStatus(state);
    if (state === 'pending' && attempt < 12) {
      poll = setTimeout(
        () => {
          if (!document.hidden && selected === key) check(key, false, attempt + 1);
        },
        Math.min(2000 + attempt * 750, 8000),
      );
    }
  }
  function restoreCurrent() {
    const rows = list();
    const tail = location.hash.match(/^#return=([a-f0-9]{12})(?:$|[?&])/);
    if (tail) {
      const row = rows.find((r) => r.key.endsWith(tail[1]));
      history.replaceState(null, '', location.pathname);
      if (row) {
        check(row.key, true);
        return;
      }
      write(
        'invalid',
        t(
          '請在原本的瀏覽器開啟，或貼上私人取件碼。已付款請不要重複付款。',
          'Open the original browser or paste your private code. If you paid, do not pay again.',
        ),
      );
      jump('recover');
      return;
    }
    if (!location.hash && rows.length) {
      const latest = rows[0];
      const choice = readChoices(latest.choices);
      if (choice) {
        choices = choice;
        topPng = pickImage(latest.key);
        syncChoices();
      }
      check(latest.key, true);
    }
  }
  function showCode() {
    if (!selected) return;
    el('key').value = selected;
    write('invalid', t('請複製並保管取件碼，請勿與別人分享。', 'Copy this code and keep it private.'));
    el('key').focus();
    el('key').select();
    jump('recover');
  }
  el('code').onclick = async () => {
    if (!selected) return;
    try {
      await navigator.clipboard.writeText(selected);
      write('receipt-note', t('已複製，請私下保存取件碼。', 'Copied. Keep the code private.'));
    } catch {
      showCode();
    }
  };
  el('lookup').onclick = () => {
    const key = el('key').value.trim().toLowerCase();
    if (!validCode(key)) {
      write('invalid', t('請輸入完整的 64 位取件碼。', 'Enter all 64 characters of your private code.'));
      return;
    }
    el('key').value = '';
    write('invalid', '');
    check(key, true);
  };
  el('key').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') el('lookup').click();
  });
  el('forget').onclick = () => {
    if (
      !confirm(
        t(
          '請先保存取件碼。清除後，這台裝置將不會自動取回卡片。',
          'Save your code first. Clearing it removes automatic access on this device.',
        ),
      )
    )
      return;
    try {
      localStorage.removeItem(ledger);
      sessionStorage.removeItem(imageSlot);
    } catch {
      write('invalid', t('請從瀏覽器清除這個網站的資料。', 'Clear the site data in your browser.'));
      return;
    }
    revision++;
    clearTimeout(poll);
    selected = null;
    currentPack = null;
    reportImg = null;
    topPng = null;
    el('key').value = '';
    delivery.hidden = true;
    el('cards').replaceChildren();
    historyButtons();
    syncChoices();
    write('invalid', t('本機取件記錄已清除。', 'Access codes cleared on this device.'));
  };
  el('again').onclick = () => check(selected, true);
  el('image').onclick = async () => {
    if (!currentPack || el('image').disabled) return;
    el('image').disabled = true;
    try {
      const { saveOutfitImage } = await import('./pack-image.js');
      await saveOutfitImage(currentPack, el('cards'));
      write(
        'receipt-note',
        t(
          '穿搭總覽圖已準備好，完整步驟在離線穿搭卡內。',
          'The image is ready. The offline cards include the full instructions.',
        ),
      );
    } catch {
      write(
        'receipt-note',
        t(
          '目前無法轉成圖片，請改用離線穿搭卡或列印。',
          'Try downloading the offline cards or printing instead.',
        ),
      );
    } finally {
      el('image').disabled = false;
    }
  };
  el('print').onclick = () => {
    if (currentPack) window.print();
  };
  el('download').onclick = () => {
    if (currentPack) saveFile(el('cards').innerHTML, zh);
  };
  el('add-back').onclick = () => el('replace-file').click();
  el('replace-file').onchange = async (e) => {
    const file = e.target.files?.[0],
      key = selected;
    e.target.value = '';
    if (!file || !currentPack) return;
    try {
      const result = await processTop(file);
      if (!currentPack || selected !== key) return;
      reportImg = result.png;
      keepImage(key, reportImg);
      drawReport();
      write(
        'receipt-note',
        t(
          '已更新本機圖片，搭配依照下單時的選項。',
          'Photo updated on this device. Styling uses your original choices.',
        ),
      );
    } catch {
      write('receipt-note', issue);
    }
  };
  el('remove-back').onclick = () => {
    reportImg = null;
    forgetImage(selected);
    drawReport();
    write('receipt-note', '');
  };

  async function ready() {
    const info = await request('config');
    active = info.state === 'ready' && info.amount === OFFER.amount && info.currency === OFFER.currency;
    display('buy', active);
    if (!active) display('resume', false);
    write(
      'ready',
      active
        ? t(
            '本機會儲存私人取件碼，付款後請回到這個瀏覽器。',
            'A private access code will be saved here. Return to this browser after checkout.',
          )
        : t(
            '目前尚未開放付款。你仍可看完整範例、試搭或使用免費工具。',
            'Checkout is currently closed. You can still view the full sample, choose an outfit or use the free tools.',
          ),
    );
  }
  function preparePurchase() {
    const existing = list().find(
      (r) =>
        r.state !== 'expired' &&
        r.state !== 'reversed' &&
        JSON.stringify(r.choices) === JSON.stringify(choices),
    );
    if (existing?.state === 'paid') {
      check(existing.key, true);
      return null;
    }
    if (existing && existing.lang !== lang) {
      check(existing.key, true);
      return null;
    }
    const pending = list().find((r) => r.state === 'pending' && Date.now() - r.time < 86400000);
    if (
      !existing &&
      pending &&
      !confirm(
        t(
          '另有一筆待確認的結帳。若已付款，請先取回穿搭卡。仍要為新選擇另外結帳嗎？',
          'You have another pending checkout. Retrieve it first if you paid. Start a separate checkout for this selection?',
        ),
      )
    ) {
      check(pending.key, true);
      return null;
    }
    const row = existing || {
      key: newCode(),
      time: Date.now(),
      state: 'pending',
      choices: { ...choices },
      lang,
    };
    if (!remember(row)) {
      write(
        'error',
        t(
          '這個瀏覽器無法保存取件碼。請允許網站儲存資料或換一個瀏覽器再結帳。',
          'This browser could not save a private access code. Enable site storage or use another browser before checkout.',
        ),
      );
      return null;
    }
    if (topPng) keepImage(row.key, topPng);
    historyButtons();
    return row;
  }
  async function goToCheckout(resume) {
    if (!active || checkoutBusy || topLoading) return;
    checkoutBusy = true;
    toggleBusy();
    let leaving = false;
    try {
      const row = resume
        ? list().find((r) => r.key === selected) || { key: selected, lang }
        : preparePurchase();
      if (!row || !validCode(row.key)) return;
      const place = resume ? 'receipt-note' : 'error';
      write(place, t('正在連線至 Waffo…', 'Opening Waffo checkout…'));
      let info = await request(
        resume ? 'resume' : 'checkout',
        resume ? { key: row.key, lang } : { key: row.key, lang: row.lang, choices: row.choices },
      );
      if (info.state === 'pending' && resume && readChoices(row.choices))
        info = await request('checkout', { key: row.key, lang: row.lang, choices: row.choices });
      write(place, '');
      if (info.state === 'checkout' && visitWaffo(info.url)) {
        leaving = true;
        return;
      }
      if (['pending', 'paid', 'expired', 'reversed'].includes(info.state)) {
        await check(row.key, true);
        return;
      }
      write(
        place,
        info.state === 'limited'
          ? messages.limited
          : t(
              '未能開啟收銀頁。請重試同一筆結帳。',
              'Could not open the payment page. Retry this same checkout. ',
            ) + help,
      );
    } finally {
      if (!leaving) {
        checkoutBusy = false;
        toggleBusy();
      }
    }
  }
  el('buy').onclick = () => goToCheckout(false);
  el('resume').onclick = () => goToCheckout(true);
  window.addEventListener('pagehide', () => {
    clearTimeout(poll);
    revision++;
    dropWardrobe();
  });
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    checkoutBusy = false;
    toggleBusy();
    historyButtons();
    ready().then(() => {
      const row = list()[0];
      if (row) check(row.key, true);
    });
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && selected && !delivery.hidden && !currentPack && el('again').hidden === false)
      check(selected);
  });
  const suggested = locationTag.match(/^#plan=(denim|wide|chinos|skirt)\.(waist|back|loose)\.(room|line|break)$/);
  if (suggested) choices = readChoices({ ...choices, top:'shirt', tone:'cream',
    piece:suggested[1], aim:suggested[2], focus:suggested[3] }) || choices;
  const inherited = locationTag.match(/^#choose=(denim|wide|chinos|skirt)\.(waist|back|loose)(\.shirt)?$/);
  if (inherited) choices = readChoices({
    ...choices, piece: inherited[1], aim: inherited[2], ...(inherited[3] ? { top: 'shirt', tone: 'cream' } : {}),
  }) || choices;
  syncChoices();
  historyButtons();
  if (suggested || inherited) {
    el('carried').hidden = false;
    history.replaceState(null, '', location.pathname + '#planner');
    jump('planner');
  } else if (locationTag === '#wardrobe') {
    history.replaceState(null, '', location.pathname + '#planner');
    jump('planner');
    el('closet').click();
  }
  ready().then(restoreCurrent);
}
