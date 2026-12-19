import { readLocalImage, paint } from './local-image.js';
import { detectPose, releasePose } from './pose.js';
import { measurePose, manualPose, samplePoints, defaults, clamp } from './try-geometry.js';
import { dressForm, sketch, drawPreview, removeBackground, asPNG, fabrics } from './try-art.js';
import { storedTops, deleteTop, clearCloset, addTop } from './wardrobe.js';
import { studioEvent as track } from './events.js';

export function initFitting() {
  const host = document.getElementById('try-on');
  if (!host) return;
  const zh = host.dataset.lang === 'zh',
    t = (cn, en) => (zh ? cn : en);
  const at = (id) => host.querySelector('#fit-' + id);
  const btn = (id, fn) => at(id).addEventListener('click', fn);
  const controls = Object.keys(defaults);
  const choices = Array.from(at('styles').querySelectorAll('button'));
  const palette = Array.from(at('colors').querySelectorAll('button'));
  const stage = at('preview');
  const opts = { ...defaults };
  let person, pose, garment, flat, request, drag;
  let style = 'tee',
    color = fabrics[0],
    mens = false,
    photo = false,
    before = false,
    custom = false,
    activeId = null;
  let pendingTop = 0,
    previewTask = 0,
    personTask = 0,
    closetTask = 0,
    urls = [],
    deletion = null,
    saving = false;
  const setButtons = () => {
    at('form').hidden = photo;
    at('clear').hidden = !photo;
    at('form').textContent = mens ? t('換女裝插圖', 'Women\'s model') : t('換男裝插圖', 'Men\'s model');
    at('badge').textContent = photo ? t('我的照片', 'My photo') : t('示範插圖', 'Sample');
    at('before').textContent = before ? t('回到試穿', 'Preview') : t('看原圖', 'Original');
    at('before').setAttribute('aria-pressed', String(before));
    at('export').disabled = !person || !garment || before;
    at('before').disabled = !person || !garment;
    at('store').disabled = !garment || saving || activeId !== null;
    at('store').textContent = activeId !== null ? t('已在衣櫥', 'In wardrobe') : t('存這件上衣', 'Save this top');
  };
  function show() {
    setButtons();
    if (!person || !garment || !pose) return;
    drawPreview(stage, person, garment, pose, opts, before, custom);
    const mini = at('mini');
    const scale = Math.min(240 / stage.width, 310 / stage.height);
    mini.width = Math.round(stage.width * scale);
    mini.height = Math.round(stage.height * scale);
    mini.getContext('2d').drawImage(stage, 0, 0, mini.width, mini.height);
  }
  function sync() {
    for (const k of controls) {
      at(k).value = String(opts[k]);
      at('o-' + k).textContent = opts[k] + at(k).dataset.suffix;
    }
  }
  function reset() {
    Object.assign(opts, defaults);
    before = false;
    sync();
    show();
  }
  const viewPhoto = () => {
    if (at('stage').getBoundingClientRect().top < 0) at('stage').scrollIntoView({ block: 'start' });
  };
  function stopPose() {
    request?.abort();
    request = null;
    releasePose();
  }
  async function sample() {
    const task = ++personTask;
    stopPose();
    person = null;
    pose = null;
    photo = false;
    drag = null;
    before = false;
    paint(stage, null);
    paint(at('mini'), null);
    at('person-file').value = '';
    at('export-info').textContent = '';
    at('status').textContent = '';
    setButtons();
    try {
      const drawing = await dressForm(mens);
      if (task !== personTask) return;
      person = drawing;
      pose = measurePose(samplePoints, person.width, person.height);
      reset();
    } catch {
      if (task === personTask)
        at('status').textContent = t(
          '無法開啟插圖。可以使用自己的照片。',
          'Sample unavailable. You can use your own photo.',
        );
    }
  }
  async function usePerson(file) {
    if (!file) return;
    const task = ++personTask;
    stopPose();
    before = false;
    drag = null;
    photo = true;
    person = null;
    pose = null;
    paint(stage, null);
    paint(at('mini'), null);
    setButtons();
    at('status').textContent = t('正在開啟照片…', 'Opening photo…');
    at('export-info').textContent = '';
    try {
      const image = await readLocalImage(file, 1600);
      if (task !== personTask) return;
      track('tryon_photo');
      person = image;
      pose = manualPose(image.width, image.height);
      reset();
      at('status').textContent = t(
        '正在本機定位肩髖，可先手動調整。',
        'Locating shoulders and hips here. You can also adjust manually.',
      );
      const local = new AbortController();
      request = local;
      let timer;
      let result;
      try {
        result = await Promise.race([
          detectPose(image, local.signal),
          new Promise((resolve) => {
            timer = setTimeout(() => resolve({ reason: 'timeout' }), 22000);
          }),
        ]);
      } catch {
        result = { reason: 'unsupported' };
      } finally {
        clearTimeout(timer);
      }
      if (task !== personTask || local.signal.aborted) return;
      stopPose();
      if (result.reason === 'group') {
        await sample();
        if (personTask === task + 1)
          at('status').textContent = t(
            '請選只有你一個人的正面穿衣照。這張合照已從工具移除。',
            'Choose a clothed photo of just yourself. The group photo was removed.',
          );
        track('tryon_group');
        return;
      }
      const located = result.points && measurePose(result.points, image.width, image.height, result.elbows);
      if (located) {
        pose = located;
        at('status').textContent = t(
          '已對齊肩髖。拖曳上衣或用滑桿微調。',
          'Shoulders and hips located. Drag or fine-tune with the sliders.',
        );
        track('tryon_pose');
      } else {
        at('status').textContent = t(
          '未能可靠定位，已用手動模式。請對齊肩線，或換正面穿衣照。',
          'Manual placement. Line up the shoulders, or choose a clear front view.',
        );
        track('tryon_manual');
      }
      show();
    } catch {
      if (task !== personTask) return;
      await sample();
      if (personTask === task + 1)
        at('status').textContent = t(
          '照片無法開啟。請改用 20 MB 內的 JPG、PNG 或 WebP。',
          'Could not open this photo. Try a JPG, PNG or WebP under 20 MB.',
        );
      track('tryon_invalid');
    }
  }
  function changed() {
    if (request) {
      stopPose();
      at('status').textContent = t('已改為手動對齊。', 'Using your manual position.');
      track('tryon_manual');
    }
    before = false;
    show();
  }
  for (const key of controls) {
    at(key).addEventListener('input', () => {
      opts[key] = at(key).valueAsNumber;
      at('o-' + key).textContent = opts[key] + at(key).dataset.suffix;
      changed();
    });
    at(key).addEventListener('change', () => track('tryon_adjust'));
  }
  stage.classList.add('ft-drag');
  stage.addEventListener('pointerdown', (e) => {
    if (!person || !e.isPrimary || e.button !== 0 || before) return;
    const rect = stage.getBoundingClientRect();
    stage.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      x: opts.x,
      y: opts.y,
      w: rect.width,
      h: rect.height,
    };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return;
    opts.x = clamp(Math.round(drag.x + (100 * (e.clientX - drag.startX)) / drag.w), -90, 90);
    opts.y = clamp(Math.round(drag.y + (100 * (e.clientY - drag.startY)) / drag.h), -90, 90);
    sync();
    changed();
  });
  stage.addEventListener('lostpointercapture', () => {
    if (drag) track('tryon_adjust');
    drag = null;
  });
  btn('pick-person', () => at('person-file').click());
  at('person-file').addEventListener('change', () => {
    const file = at('person-file').files[0];
    at('person-file').value = '';
    usePerson(file);
  });
  btn('clear', () => {
    sample();
    track('tryon_clear');
  });
  btn('form', () => {
    mens = !mens;
    sample();
  });
  btn('reset', reset);
  btn('before', () => {
    before = !before;
    show();
    track('tryon_compare');
  });
  btn('export', async () => {
    const task = ++previewTask,
      bodyId = personTask;
    try {
      const png = await asPNG(stage);
      if (task !== previewTask || bodyId !== personTask) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(png);
      a.download = 'BodyShapeTest-try-on.png';
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 60000);
      at('export-info').textContent = photo
        ? t(
            '下載的圖片包含你的人物照，請妥善保管。',
            'The downloaded preview includes your photo. Keep it private.',
          )
        : t('已建立示範預覽圖。', 'Sample preview created.');
      track('tryon_export');
    } catch {
      at('export-info').textContent = t(
        '無法下載。請使用瀏覽器的截圖功能。',
        'Unable to save the preview. Try a screenshot.',
      );
    }
  });
  function hideAsk() {
    deletion = null;
    at('ask').hidden = true;
  }
  function markSelected() {
    for (const el of at('items').querySelectorAll('[data-use]'))
      el.setAttribute('aria-pressed', String(Number(el.dataset.use) === activeId));
  }
  function updateTop() {
    hideAsk();
    at('custom').hidden = !custom;
    at('colors').hidden = custom;
    at('cut-control').hidden = !flat;
    at('how').hidden = custom;
    before = false;
    choices.forEach((el) => el.setAttribute('aria-pressed', String(!custom && el.dataset.style === style)));
    palette.forEach((el) => el.setAttribute('aria-pressed', String(el.dataset.fabric === color)));
    at('color').value = color;
    at('file-status').textContent = '';
    at('store-status').textContent = '';
    paint(at('cut'), custom ? garment : null);
    paint(at('item'), garment);
    markSelected();
    show();
  }
  function useTemplate() {
    pendingTop++;
    flat = null;
    activeId = null;
    custom = false;
    garment = sketch(style, color);
    updateTop();
  }
  for (const b of choices)
    b.addEventListener('click', () => {
      style = b.dataset.style;
      useTemplate();
      track('tryon_template');
    });
  for (const b of palette)
    b.addEventListener('click', () => {
      color = b.dataset.fabric;
      useTemplate();
    });
  at('color').addEventListener('input', () => {
    color = at('color').value;
    useTemplate();
  });
  btn('remove', useTemplate);
  function cut() {
    if (!flat) return;
    activeId = null;
    custom = true;
    const level = at('bg').valueAsNumber;
    at('bg-value').textContent = level;
    const result = removeBackground(flat, level);
    garment = result.canvas;
    updateTop();
    at('top-status').textContent = result.warning
      ? t(
          '背景難分離，已保留原圖。請換對比清楚的底色或調整強度。',
          'Background unclear. Kept the original. Change the contrast or adjust the slider.',
        )
      : level
        ? t(
            '檢查縮圖。若衣服也消失了，請降低去背強度。',
            'Check the thumbnail. Reduce removal if parts of the top disappear.',
          )
        : t('保留原圖。', 'Using the whole image.');
  }
  let frame;
  at('bg').addEventListener('input', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(cut);
  });
  async function openTop(file, id = null) {
    const task = ++pendingTop;
    at('file-status').textContent = '';
    try {
      const image = await readLocalImage(file, 960);
      if (task !== pendingTop) return;
      if (id != null) {
        flat = null;
        custom = true;
        activeId = id;
        garment = image;
        updateTop();
        at('top-status').textContent = t('正在試穿衣櫥中的上衣。', 'Trying on a saved top.');
        track('closet_wear');
      } else {
        flat = image;
        at('bg').value = '36';
        cut();
        track('tryon_own_top');
      }
      viewPhoto();
    } catch {
      if (task !== pendingTop) return;
      const error = t(
        '無法讀取上衣。請選擇清楚的平鋪照，使用 20 MB 內的 JPG、PNG 或 WebP。',
        'Unable to open the top. Try a flat-lay JPG, PNG or WebP under 20 MB.',
      );
      at('file-status').textContent = error;
      at('file-status').scrollIntoView({ block: 'center' });
      track('tryon_invalid');
    }
  }
  btn('pick-top', () => at('top-file').click());
  at('top-file').addEventListener('change', () => {
    const file = at('top-file').files[0];
    at('top-file').value = '';
    if (file) openTop(file);
  });
  // 只有單獨的衣服畫布會寫入本機資料庫。衣櫥讀寫出錯不影響試穿和下載。
  function releaseItems() {
    at('items').replaceChildren();
    for (const u of urls) URL.revokeObjectURL(u);
    urls = [];
  }
  const storageError = () => {
    at('count').textContent = t('儲存空間不可用', 'Storage unavailable');
    at('store-status').textContent = t(
      '無法使用這個瀏覽器的儲存空間，仍可試穿和下載。',
      'Storage unavailable here. You can still preview and download.',
    );
  };
  function ask(id) {
    deletion = id;
    at('ask-label').textContent =
      id === 'all'
        ? t(
            '確定刪除此瀏覽器裡全部已存的上衣？此操作無法復原。',
            'Delete all saved tops in this browser? This cannot be undone.',
          )
        : t(
            '從本機衣櫥刪除第 ' + id + ' 件上衣？此操作無法復原。',
            'Delete top #' + id + ' from this browser? This cannot be undone.',
          );
    at('ask').hidden = false;
    at('cancel').focus({ preventScroll: true });
    at('ask').scrollIntoView({ block: 'nearest' });
  }
  async function refresh() {
    const cycle = ++closetTask;
    try {
      const items = await storedTops();
      if (cycle !== closetTask) return;
      releaseItems();
      if (!items.some((item) => item.id === activeId)) activeId = null;
      for (const { id, png } of items) {
        if (!(png instanceof Blob) || png.type !== 'image/png' || !Number.isSafeInteger(id)) continue;
        const url = URL.createObjectURL(png);
        urls.push(url);
        const article = document.createElement('article'),
          use = document.createElement('button'),
          del = document.createElement('button');
        const img = document.createElement('img');
        img.src = url;
        img.alt = '';
        img.loading = 'lazy';
        use.type = del.type = 'button';
        use.dataset.use = String(id);
        use.append(img, t('試穿 #', 'Try #') + id);
        use.addEventListener('click', () => openTop(png, id));
        del.className = 'bs-link';
        del.textContent = t('刪除', 'Delete');
        del.setAttribute('aria-label', del.textContent + ' #' + id);
        del.addEventListener('click', () => ask(id));
        article.append(use, del);
        at('items').append(article);
      }
      at('count').textContent = items.length
        ? t('已存 ' + items.length + ' / 18 件', items.length + ' / 18 saved')
        : t('還沒有儲存上衣。', 'No tops saved yet.');
      at('empty').hidden = items.length === 0;
      markSelected();
      setButtons();
    } catch {
      if (cycle === closetTask) storageError();
    }
  }
  btn('store', async () => {
    if (!garment || saving || activeId !== null) return;
    const top = garment;
    saving = true;
    hideAsk();
    setButtons();
    try {
      const id = await addTop(await asPNG(top));
      if (garment === top) activeId = id;
      at('store-status').textContent = t('已將上衣存到本機衣櫥。', 'Top saved in this browser.');
      track('closet_save');
      await refresh();
    } catch (e) {
      if (e.message === 'limit')
        at('store-status').textContent = t(
          '已存滿 18 件，請先移除一件。',
          'All 18 spaces are in use. Remove a top to add another.',
        );
      else storageError();
      track('closet_error');
    } finally {
      saving = false;
      setButtons();
    }
  });
  btn('empty', () => ask('all'));
  btn('cancel', hideAsk);
  btn('confirm', async () => {
    const id = deletion;
    if (id === null) return;
    hideAsk();
    pendingTop++;
    try {
      if (id === 'all') await clearCloset();
      else await deleteTop(id);
      if (activeId !== null && (id === 'all' || activeId === id)) useTemplate();
      at('store-status').textContent = t('已從本機衣櫥刪除。', 'Removed from this browser.');
      track('closet_delete');
      await refresh();
    } catch {
      storageError();
    }
  });
  const start = () => {
    style = 'tee';
    color = fabrics[0];
    mens = false;
    at('pick-person').disabled = false;
    at('pick-top').disabled = false;
    useTemplate();
    sample();
    refresh();
  };
  window.addEventListener('pagehide', () => {
    stopPose();
    cancelAnimationFrame(frame);
    personTask++;
    pendingTop++;
    previewTask++;
    closetTask++;
    person = garment = flat = pose = drag = null;
    photo = false;
    releaseItems();
    hideAsk();
    for (const id of ['mini', 'preview', 'cut', 'item']) paint(at(id), null);
    at('person-file').value = '';
    at('top-file').value = '';
  });
  window.addEventListener('pageshow', (e) => {
    if (e.persisted) start();
  });
  start();
}
