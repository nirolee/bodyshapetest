import { initLookbook } from './lookbook.js';
import { fashion } from './figure.js';
import { wardrobeWords, swatches, styles, positionAdvice } from './looks.js';
import { detectPose, releasePose } from './pose.js';
import { readLocalImage, readSwatch, paint } from './local-image.js';
import { studioEvent as track } from './events.js';

export function initStudio() {
  const host = document.getElementById('studio');
  if (!host) return;
  const zh = host.dataset.lang === 'zh';
  const t = (cn, en) => (zh ? cn : en);
  const at = (id) => host.querySelector('#bs-' + id);
  const btn = (id, handler) => at(id).addEventListener('click', handler);
  const state = { zh, mens: host.dataset.mode === 'men', piece: 0, aim: 1, fabric: null };
  const updateLooks = initLookbook(document.getElementById('bs-extras') || host, state);
  const camera = at('camera'),
    band = at('band'),
    hem = at('hem'),
    canvas = at('photo');
  let photo = null,
    committed = null,
    request,
    active = false;
  let usePhotoColor = false;
  const bits = (id, fn) => Array.from(at(id).querySelectorAll('button')).forEach(fn);

  function draw() {
    const { piece, aim, mens, fabric } = state;
    const words = wardrobeWords(zh, mens, !!fabric);
    const opts = { mens, fabric, guide: true };
    at('a').innerHTML = fashion(piece, 'loose', { ...opts, id: 'figurea' });
    at('b').innerHTML = fashion(piece, styles[aim], { ...opts, id: 'figureb' });
    at('caption').textContent = words.captions[aim];
    at('mode').textContent = mens ? t('看女裝示意', 'Women\'s looks') : t('看男裝示意', 'Men\'s looks');
    at('tip').textContent = words.titles[aim];
    at('step').textContent = words.moves[aim] + ' ' + words.cues[piece];
    at('fabric').value = fabric || swatches[piece];
    at('dot').style.backgroundColor = at('fabric').value;
    at('original').hidden = !fabric;
    bits('pieces', (b, i) => {
      b.setAttribute('aria-pressed', String(i === piece));
      b.querySelector('i').style.backgroundColor = i === piece && fabric ? fabric : swatches[i];
      b.querySelector('span').textContent = i === piece ? words.items[i] : words.labels[i];
    });
    bits('aims', (b, i) => b.setAttribute('aria-pressed', String(i === aim)));
    at('answer').hidden = !committed;
    if (committed) {
      at('answer-title').textContent = committed.sample ? t('插圖練習', 'Sample guide') : t('我的照片', 'My photo');
      at('verdict').textContent = positionAdvice(zh, aim, committed.hem - committed.band, committed.scale);
    }
    updateLooks();
  }

  function guides() {
    if (!photo) return;
    const bh = band.valueAsNumber,
      hh = hem.valueAsNumber;
    const keep = hh - bh <= Math.min(3, photo.scale * 0.075);
    at('belt-line').style.top = bh + '%';
    at('hem-line').style.top = hh + '%';
    at('belt-line').hidden = photo.preview;
    at('guide').hidden = !photo.preview;
    at('guide').style.top = (keep ? hh : Math.min(96, bh + (state.aim === 2 ? 0.034 * photo.scale : 0))) + '%';
    at('guide').firstElementChild.textContent = keep
      ? t('維持這裡', 'Keep here')
      : state.aim === 2
        ? t('內搭到這裡', 'Inner layer')
        : t('試試這裡', 'Try here');
    at('direction').textContent = photo.preview
      ? positionAdvice(zh, state.aim, hh - bh, photo.scale)
      : t('用滑桿移動兩條線，先對準腰頭，再對準下襬。', 'Move the sliders to match your waistband and front hem.');
    at('apply').textContent = photo.preview
      ? t('完成，看穿搭', 'Done, see looks')
      : t('看建議位置', 'Show suggested hem');
  }

  function sampling(enabled) {
    if (!photo) return;
    photo.picking = enabled;
    at('art').classList.toggle('bs-picking', enabled);
    at('swatch').setAttribute('aria-pressed', String(enabled));
    at('swatch').querySelector('i').style.backgroundColor = photo.color || 'transparent';
    at('swatch').querySelector('span').textContent = enabled
      ? t('取消取色', 'Cancel')
      : photo.color
        ? t('重新取色', 'Pick again')
        : t('從照片取下身顏色', 'Pick a color from the photo');
    at('undo').hidden = !photo.color;
    at('color-hint').textContent = enabled
      ? t('點一下照片中的褲子或裙子，避開陰影。', 'Tap the trousers or skirt. Avoid shadows.')
      : photo.color
        ? t('顏色將套用到穿搭插圖。', 'The illustration will use this color.')
        : '';
  }

  function clear({ redraw = true } = {}) {
    request?.abort();
    request = null;
    if (photo && !photo.sample) releasePose();
    committed = photo = null;
    paint(canvas, null);
    canvas.hidden = true;
    at('drawing').replaceChildren();
    at('drawing').hidden = true;
    at('points').replaceChildren();
    at('art').classList.remove('bs-picking');
    at('status').textContent = '';
    at('editor').hidden = true;
    at('help').hidden = false;
    at('swatch').querySelector('i').style.backgroundColor = '';
    at('file').value = at('take').value = '';
    if (usePhotoColor) state.fabric = null;
    usePhotoColor = false;
    if (redraw) draw();
  }

  function start(sample, ratio) {
    photo = { sample, scale: 30, preview: false, touched: false, color: null };
    at('help').hidden = true;
    at('editor').hidden = false;
    at('drawing').hidden = !sample;
    at('sampling').hidden = sample;
    at('art').style.setProperty('--ar', String(ratio));
    canvas.hidden = sample;
    band.value = sample ? '39.6' : '43';
    hem.value = sample ? '50.6' : '54';
    sampling(false);
    guides();
    camera.scrollTop = 0;
  }

  function open(sample = false) {
    if (!camera.open) camera.showModal();
    camera.scrollTop = 0;
    if (sample) {
      clear();
      start(true, 216 / 456);
      track('style_sample_open');
    } else if (committed && photo) {
      band.value = committed.band;
      hem.value = committed.hem;
      photo.color = usePhotoColor ? state.fabric : null;
      photo.preview = true;
      sampling(false);
      guides();
    }
    if (photo?.sample) {
      at('drawing').innerHTML = fashion(state.piece, 'loose', { ...state, id: 'figuresample' });
      at('status').textContent = t(
        '插圖範例，可移動滑桿或直接看建議。',
        'Sample illustration. Move the sliders or preview the guide.',
      );
    }
  }

  async function load(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    clear();
    track('style_photo_selected');
    request = new AbortController();
    const { signal } = request;
    at('status').textContent = t('正在開啟照片…', 'Opening your photo…');
    try {
      const image = await readLocalImage(file);
      if (signal.aborted) return;
      if (image.width / image.height < 0.25 || image.width / image.height > 3) throw Error('size');
      paint(canvas, image);
      start(false, canvas.width / canvas.height);
    } catch (err) {
      if (signal.aborted) return;
      at('status').textContent =
        err.message === 'big'
          ? t('請選小於 20 MB 的照片。', 'Choose a photo under 20 MB.')
          : t('照片無法開啟，請改用清晰的 JPG 或 PNG。', 'Could not open this image. Try a clear JPG or PNG.');
      track('style_photo_invalid');
      return;
    }
    at('status').textContent = t(
      '正在本機找肩髖… 也可以直接手動調整。',
      'Finding shoulders and hips on your device. You can adjust the guides now.',
    );
    let timer;
    let result;
    try {
      result = await Promise.race([
        detectPose(canvas, signal),
        new Promise((resolve) => {
          timer = setTimeout(() => resolve({ reason: 'timeout' }), 12000);
        }),
      ]);
    } catch {
      result = { reason: 'error' };
    } finally {
      clearTimeout(timer);
    }
    if (signal.aborted || !photo) return;
    if (photo.touched) return;
    if (result.reason) {
      at('status').textContent =
        result.reason === 'group'
          ? t(
              '有多人入鏡，請換單人照或手動調整。',
              'Several people in view. Choose a solo photo or adjust manually.',
            )
          : t(
              '未能自動定位，請手動對準兩條線，或換一張正面照。',
              'Automatic guides unavailable. Adjust both lines or choose another front-facing photo.',
            );
      track(
        result.reason === 'group'
          ? 'style_pose_group'
          : ['error', 'timeout'].includes(result.reason)
            ? 'style_pose_error'
            : 'style_pose_manual',
      );
      return;
    }
    photo.scale = result.hip - result.shoulder;
    band.value = String(result.band);
    hem.value = String(result.hem);
    for (const [x, y] of result.points) {
      const dot = document.createElement('i');
      dot.style.left = x + '%';
      dot.style.top = y + '%';
      at('points').appendChild(dot);
    }
    at('status').textContent = t(
      '綠點是肩髖，線條是估計起點。請對準實際腰頭和下襬。',
      'Dots show shoulders and hips. Adjust the starting lines to your actual clothing.',
    );
    track('style_pose_ready');
    guides();
  }

  btn('open', () => {
    open();
    track('style_photo_open');
  });
  btn('demo', () => open(true));
  btn('edit', () => open());
  btn('sample', () => open(true));
  btn('choose', () => at('file').click());
  btn('snap', () => at('take').click());
  btn('close', () => camera.close());
  btn('remove', () => {
    clear();
    at('choose').focus();
  });
  btn('clear', () => {
    clear();
    at('open').focus();
  });
  for (const k of ['file', 'take']) at(k).addEventListener('change', load);
  camera.addEventListener('close', () => {
    if (!committed) clear();
  });
  window.addEventListener('pagehide', () => clear());
  btn('swatch', () => sampling(!photo.picking));
  btn('undo', () => {
    photo.color = null;
    sampling(false);
  });
  btn('photo', (e) => {
    if (photo?.picking) {
      photo.color = readSwatch(canvas, e);
      sampling(false);
      track('style_color_pick');
    }
  });
  [band, hem].forEach((input) =>
    input.addEventListener('input', () => {
      if (!photo) return;
      photo.touched = true;
      photo.preview = false;
      at('status').textContent = t('使用手動調整的位置。', 'Using your guide positions.');
      guides();
    }),
  );
  btn('apply', () => {
    if (!photo) return;
    photo.touched = true;
    sampling(false);
    if (!photo.preview) {
      photo.preview = true;
      at('status').textContent = t(
        '紫線是建議位置。可再調整滑桿。',
        'The purple line is a suggested placement. Adjust again if needed.',
      );
      guides();
      return;
    }
    committed = { sample: photo.sample, scale: photo.scale, band: band.valueAsNumber, hem: hem.valueAsNumber };
    if (photo.color || usePhotoColor) state.fabric = photo.color;
    usePhotoColor = !!photo.color;
    camera.close();
    draw();
    at('answer').focus({ preventScroll: true });
    at('answer').scrollIntoView({ block: 'center' });
    track(photo.sample ? 'style_sample_result' : 'style_photo_result');
  });
  btn('lines', () => {
    const off = at('stage').classList.toggle('bs-no-lines');
    at('lines').setAttribute('aria-pressed', String(!off));
    at('lines').textContent = off ? t('顯示參考線', 'Show lines') : t('隱藏參考線', 'Hide lines');
  });
  btn('mode', () => {
    state.mens = !state.mens;
    draw();
    track('style_compare');
  });
  btn('measure', () => track('style_measure_open'));
  at('next')?.addEventListener('click', () => track(committed?.sample ? 'style_sample_measure' : 'style_photo_measure'));
  btn('original', () => {
    state.fabric = null;
    usePhotoColor = false;
    draw();
  });
  at('fabric').addEventListener('input', (e) => {
    state.fabric = e.target.value;
    usePhotoColor = false;
    draw();
  });
  for (const [group, key] of [
    ['pieces', 'piece'],
    ['aims', 'aim'],
  ]) {
    bits(group, (b, i) =>
      b.addEventListener('click', () => {
        state[key] = i;
        // Remember explicit clothing selections for this page only.
        if (!state.mens && host.dataset.mode === 'women') {
          host.dataset[key] = String(i);
          host.dispatchEvent(new Event('outfit-choice'));
        }
        draw();
        track(key === 'piece' ? 'style_piece_change' : 'style_compare');
      }),
    );
  }
  document.addEventListener('click', (e) => {
    const link = e.target.closest?.('[data-try-look]');
    if (!link) return;
    const { tryLook, tryPiece, tryPhoto } = link.dataset;
    if (!/^[012]$/.test(tryLook)) return;
    track(link.closest('[data-from-result="false"]') ? 'mens_look_example' : 'style_from_result');
    state.aim = Number(tryLook);
    if (/^[012]$/.test(tryPiece)) state.piece = Number(tryPiece);
    state.mens = host.dataset.mode === 'men';
    draw();
    if (tryPhoto !== undefined) {
      // 保留已標記的照片和原始位置，依照這組穿法重畫建議線。
      open();
      if (!photo?.sample) track('style_photo_open');
      track('style_compare_photo');
    } else if (link.getAttribute('href') === '#lookbook' && tryPiece !== undefined) {
      e.preventDefault();
      const preview = document.getElementById('look-preview');
      if (preview.getAttribute('aria-expanded') !== 'true') preview.click();
      else document.getElementById('look-details').scrollIntoView({ block: 'start' });
    }
  });
  at('open').disabled = false;
  for (const btn of document.querySelectorAll('[data-try-photo]')) btn.hidden = false;
  const shirt = location.hash.match(/^#shirt=(denim|wide|chinos)\.(waist|back|loose)$/);
  if (state.mens && shirt) {
    state.piece = ['denim', 'wide', 'chinos'].indexOf(shirt[1]);
    state.aim = ['waist', 'back', 'loose'].indexOf(shirt[2]);
    draw();
    at('open').focus({ preventScroll: true });
  }
}
