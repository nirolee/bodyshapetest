import { parseTable, fitSizes, sampleTable, measures, selectedKeys } from './sizes.js';
import { readLocalImage, paint } from './local-image.js';
import { studioEvent as track } from './events.js';

export function initSizeChart() {
  const root = document.getElementById('size-match');
  if (!root) return;
  const zh = root.dataset.lang === 'zh';
  const t = (cn, en) => (zh ? cn : en);
  const at = (id) => root.querySelector('#sz-' + id);
  const element = (tag, txt, cls) => {
    const n = document.createElement(tag);
    if (txt != null) n.textContent = txt;
    if (cls) n.className = cls;
    return n;
  };
  const btn = (id, fn) => at(id).addEventListener('click', fn);
  const labels = {
    chest: t('胸圍', 'Chest'),
    waist: t('腰圍', 'Waist'),
    hips: t('臀圍', 'Hips'),
    pending: t('請選擇', 'Choose'),
    skip: t('略過', 'Skip'),
  };
  const flatLabels = {
    chest: t('胸寬', 'Chest width'),
    waist: t('腰寬', 'Waist width'),
    hips: t('臀寬', 'Hip width'),
  };
  const errors = {
    empty: t('請先加入尺寸表，或試用範例。', 'Add a chart or try the example first.'),
    long: t('表格太大，請只保留需要的欄位和最多 40 個尺碼。', 'Keep only the needed columns and up to 40 sizes.'),
    columns: t(
      '請讓每列欄位數相同，最多 8 欄數字。把合併欄拆開，或移除不需比對的欄位。',
      'Use the same number of columns in every row, up to eight. Separate merged cells or remove unneeded columns.',
    ),
    label: t(
      '第一欄請用 S、M、XL、38 等尺碼。標題列以「尺碼」或 Size 開頭，其他文字請刪除。',
      'Start each row with a size such as S, M, XL or 38. Begin the optional header with Size and remove other text.',
    ),
    duplicate: t('尺碼重複了，請核對原表。', 'Duplicate size. Check against the original.'),
    decimal: t('小數請用點，欄位請用空格分開。', 'Use a decimal point and spaces between columns.'),
    value: t(
      '請核對這一列。數字用 72 或 72.5，範圍由小到大，如 70–75。',
      'Use numbers like 72 or 72.5, or an increasing range like 70–75. Check the original row.',
    ),
    units: t(
      '表格的單位和所選單位不一致。請只保留一種單位，並核對「表格單位」。',
      'The chart and selected units disagree. Keep just one unit in the chart and check Chart unit.',
    ),
    scale: t(
      '表內有不尋常的大小，請檢查單位、辨識數字及平量或整圈的選擇。',
      'A chart value looks unusual. Check digits, units, and whether it lists flat widths or full measurements.',
    ),
    input: t(
      '請檢查輸入值和單位，使用正數及最多兩位小數。',
      'Check your values and units. Use positive numbers with up to two decimal places.',
    ),
    mapping: t(
      '請在核對表格上方選擇要比對的欄位，每個部位只能選一次。',
      'Choose the columns above the table. Use each measurement only once.',
    ),
    conflict: t(
      '原表標示的量法不符。請確認這是身體、平量還是成衣整圈尺寸。',
      'The chart wording suggests a different method. Check body, flat width or full garment measurements.',
    ),
    missing: t('至少選一個適用欄位並填入對應數字。', 'Map and enter at least one measurement for this item.'),
    confirm: t(
      '請先核對並勾選確認框，避免讀錯數字。',
      'Review the chart and tick the confirmation box before comparing.',
    ),
    mode: t('請核對商品和量法。', 'Check the item and measurement method.'),
  };
  let parsed,
    columns = [],
    controller = null,
    sample = false;
  const message = (result) =>
    (result.line ? t('第 ' + result.line + ' 行 · ', 'Line ' + result.line + ' · ') : '') +
    (errors[result.error] || errors.value);
  const activeKeys = () => selectedKeys[at('kind').value];
  const clearResult = (review = false) => {
    if (review) at('confirm').checked = false;
    at('error').textContent = '';
    at('result').replaceChildren();
    at('result').hidden = true;
  };
  function describe() {
    const flat = at('mode').value === 'flat',
      body = at('mode').value === 'body';
    const text = body
      ? t(
          '用自己的圍度，對照店家建議的身體尺寸。',
          'Compare your own measurements with the store’s recommended body sizes.',
        )
      : flat
        ? t(
            '取一件合身的衣物平放，量單面寬度。數字不加倍，也不要填身體圍度。',
            'Lay a similar garment you like flat. Enter its width across one side. Do not double it or use body measurements.',
          )
        : t(
            '用合身衣物的整圈尺寸比對。請勿直接填入身體圍度。',
            'Use the full circumference of a similar garment you like. Leave body measurements out.',
          );
    at('method').textContent = text;
    at('your').textContent = body
      ? t('我的身體尺寸', 'My measurements')
      : flat
        ? t('合身衣物平量', 'My garment, flat')
        : t('合身衣物整圈', 'My garment, around');
    at('note').textContent = t(
      '至少填一項。缺少的部位不列入比對。',
      'Enter at least one value. Blank fields are left out.',
    );
    for (const key of measures) {
      at('for-' + key).hidden = !activeKeys().includes(key);
      at('for-' + key).querySelector('span').textContent = (flat ? flatLabels : labels)[key];
    }
    for (const select of columns) {
      for (const option of select.options)
        option.textContent =
          flat && measures.includes(option.value) ? flatLabels[option.value] : labels[option.value];
    }
  }
  function updateTable() {
    clearResult(true);
    parsed = parseTable(at('text').value);
    at('table').replaceChildren();
    columns = [];
    at('reviewed').hidden = !!parsed.error;
    at('parse').textContent = parsed.error && at('text').value ? message(parsed) : '';
    if (parsed.error) return;
    const checkColumns = () => {
      const anyMissing = columns.some((sel) => sel.value === 'pending');
      for (const sel of columns) sel.setAttribute('aria-invalid', String(sel.value === 'pending'));
      at('parse').textContent = anyMissing
        ? t(
            '還有未確認的欄位。請指定每一欄的量法，不用的欄位請選「略過」。',
            'Choose a label for each unrecognized column or select Skip.',
          )
        : parsed.rotated
          ? t('已將橫向尺碼轉成直列，請與原表核對。', 'Sizes are transposed. Check the rows against the original.')
          : '';
    };
    const table = element('table'),
      head = table.createTHead().insertRow(),
      size = element('th', t('尺碼', 'Size'));
    size.scope = 'col';
    head.append(size);
    for (let i = 0; i < parsed.width; i++) {
      const th = element('th');
      th.scope = 'col';
      const label = element('label', parsed.header[i] || t('第 ' + (i + 1) + ' 欄', 'Col ' + (i + 1)));
      const sel = element('select');
      for (const [key, txt] of Object.entries(labels)) sel.add(new Option(txt, key));
      sel.value = parsed.keys[i] === 'skip' ? 'pending' : parsed.keys[i];
      sel.addEventListener('change', () => {
        clearResult(true);
        checkColumns();
      });
      columns.push(sel);
      label.append(sel);
      th.append(label);
      head.append(th);
    }
    const body = table.createTBody();
    for (const row of parsed.rows) {
      const tr = body.insertRow();
      const label = element('th', row.label);
      label.scope = 'row';
      tr.append(label);
      for (const [lo, hi] of row.cells) tr.insertCell().textContent = lo === hi ? String(lo) : lo + '–' + hi;
    }
    at('table').append(table);
    checkColumns();
    describe();
  }
  function displayResult(result) {
    const target = at('result');
    const { rows, status, missing, mode, inputUnit, matched, outside } = result;
    const flat = mode === 'flat';
    const names = flat ? flatLabels : labels;
    const value = (v) => {
      const n = v / (inputUnit === 'in' ? 2.54 : 1);
      const a = Math.round(n * 100) / 100;
      return n > 0 && a === 0 ? '<0.01' : String(a);
    };
    const best = rows[0].label;
    const titles = {
      fit:
        mode === 'body'
          ? t('符合已填圍度 · ' + best, 'Matches the values entered · ' + best)
          : t('符合參考衣物 · ' + best, 'Matches your garment · ' + best),
      overlap: t('有 ' + matched + ' 個尺碼符合', matched + ' sizes match'),
      between: t('落在尺碼之間', 'Between listed sizes'),
      outside: t('超出表格範圍', 'Outside the chart'),
    };
    const advice = {
      fit: t('請再核對版型、布料彈性和長度。', 'Check the cut, stretch and length before ordering.'),
      overlap: t(
        '以下依接近區間中心的程度排序。比較喜歡的鬆緊度，再向店家確認。',
        'The closest range centers come first. Check your preferred ease with the store.',
      ),
      between: t(
        '沒有一列完全符合。先看差距，確認哪些位置需要活動空間。',
        'No row matches every value. Check which areas need room to move.',
      ),
      outside: t(
        outside.map((k) => names[k]).join('、') + ' 超出標示值。下列僅供比對，請詢問店家其他尺寸。',
        'Outside the listed values for ' +
          outside.map((k) => names[k]).join(', ') +
          '. These are comparisons only. Ask about other sizes.',
      ),
    };
    target.append(
      element(
        'span',
        sample ? t('範例 · 非本人資料', 'EXAMPLE · SAMPLE VALUES') : t('你的尺寸對照', 'YOUR SIZE COMPARISON'),
        'bs-tag',
      ),
    );
    target.append(element('h3', titles[status]), element('p', advice[status]));
    if (missing.length)
      target.append(
        element(
          'p',
          t('未比對：', 'Not compared · ') + missing.map((k) => names[k]).join(zh ? '、' : ', '),
          'sz-warn',
        ),
      );
    target.append(
      element(
        'p',
        t('已統一為 ', 'In your unit · ') + inputUnit + ' · ' + result.used.map((k) => names[k]).join(' / '),
      ),
    );
    rows.slice(0, Math.max(2, matched)).forEach((row, index) => {
      const block = element('div', null, 'sz-match');
      block.append(
        element(
          'strong',
          row.label +
            ' · ' +
            (row.worst === 0 ? t('符合', 'Match') : index === 0 ? t('最接近', 'Nearest') : t('對照', 'Compare')),
        ),
      );
      for (const item of row.details) {
        const { lo, hi, delta, key } = item;
        const line = element('div', null, 'sz-match-line');
        line.append(element('span', names[key] + ' ' + value(lo) + (lo === hi ? '' : '–' + value(hi))));
        const note =
          delta === 0
            ? t('符合', 'Match')
            : delta > 0
              ? t('你填的數值低 ' + value(delta), value(delta) + ' below')
              : t('你填的數值高 ' + value(-delta), value(-delta) + ' above');
        line.append(element('b', note, delta ? 'sz-warn' : ''));
        block.append(line);
      }
      target.append(block);
    });
    target.hidden = false;
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: 'start' });
  }
  function compare() {
    clearResult();
    const result = fitSizes(parsed, {
      map: columns.map((c) => c.value),
      mode: at('mode').value,
      chartUnit: at('unit').value,
      inputUnit: at('input-unit').value,
      kind: at('kind').value,
      target: Object.fromEntries(measures.map((k) => [k, at(k).value.trim().replace(',', '.')])),
    });
    const reason = parsed?.error
      ? parsed
      : result.error
        ? result
        : !at('confirm').checked
          ? { error: 'confirm' }
          : null;
    if (reason) {
      at('error').textContent = message(reason);
      if (reason.error === 'mapping') columns.find((sel) => sel.value === 'pending')?.focus();
      track('size_check_fields');
      return;
    }
    displayResult(result);
    track(sample ? 'size_example_result' : 'size_compare');
  }
  function pending(active) {
    at('scanning').hidden = !active;
    for (const id of ['open', 'run', 'sample', 'han']) at(id).disabled = active;
    at('text').readOnly = active;
    at('progress').removeAttribute('value');
  }
  function stop() {
    controller?.abort();
    controller = null;
    pending(false);
  }
  function clearImage() {
    paint(at('photo'), null);
    at('preview').hidden = true;
    at('file').value = '';
  }
  function clearNumbers() {
    for (const key of measures) at(key).value = '';
  }
  function reset() {
    stop();
    clearImage();
    clearNumbers();
    sample = false;
    at('text').value = '';
    at('notice').textContent = '';
    at('mode').value = 'body';
    at('unit').value = 'cm';
    at('input-unit').value = 'cm';
    at('kind').value = 'dress';
    updateTable();
    describe();
  }
  async function scan(file) {
    if (!file) return;
    if (sample) reset();
    stop();
    clearImage();
    clearResult(true);
    const local = new AbortController();
    controller = local;
    const { signal } = local;
    pending(true);
    at('notice').textContent = t('正在開啟圖片…', 'Opening image…');
    at('text').value = '';
    updateTable();
    try {
      const snap = await readLocalImage(file, 2200);
      if (signal.aborted) return;
      paint(at('photo'), snap);
      at('preview').hidden = false;
      track('size_scan_start');
      at('notice').textContent = t(
        '正在載入本站辨識工具，首次使用可能需要一些時間。',
        'Loading the scanner from this site. The first scan can take a moment.',
      );
      const { readChart } = await import('./ocr.js');
      if (signal.aborted) return;
      const raw = await readChart(snap, at('han').checked, signal, (p) => {
        if (signal.aborted) return;
        at('notice').textContent = t('正在裝置上辨識文字…', 'Reading text on this device…');
        at('progress').value = p;
      });
      if (signal.aborted) return;
      at('text').value = raw;
      updateTable();
      at('notice').textContent = parsed.error
        ? t(
            '無法直接讀成表格。可參考上圖修正文字，或直接手動輸入。',
            'Could not read a complete table. Correct the text using the image or type the rows manually.',
          )
        : t(
            '已辨識。請逐列核對數字、欄位與單位後再比對。',
            'Text ready. Check every row, column and unit against the image.',
          );
      track(parsed.error || columns.some((s) => s.value === 'pending') ? 'size_scan_review' : 'size_scan_ready');
    } catch (error) {
      if (signal.aborted) return;
      at('notice').textContent = at('preview').hidden
        ? t(
            '打不開圖片。請試試小於 20 MB 的 JPG、PNG 或 WebP，或手動輸入。',
            'Try a JPG, PNG or WebP under 20 MB, or type the table below.',
          )
        : t(
            '辨識暫時不可用。可以參考上圖直接輸入或貼上尺寸表。',
            'Scan unavailable. Use the image above to enter the rows or paste a table.',
          );
      track('size_scan_error');
    } finally {
      if (controller === local) {
        controller = null;
        pending(false);
      }
    }
  }
  btn('open', () => at('file').click());
  at('file').addEventListener('change', () => scan(at('file').files[0]));
  at('text').addEventListener('paste', (event) => {
    const image = event.clipboardData?.files?.[0];
    if (!controller && image?.type?.startsWith('image/')) {
      event.preventDefault();
      scan(image);
    }
  });
  btn('cancel', () => {
    stop();
    at('notice').textContent = t('已取消。可以手動輸入。', 'Scan canceled. You can enter the rows manually.');
    track('size_scan_cancel');
  });
  btn('reset', reset);
  btn('sample', () => {
    reset();
    sample = true;
    at('text').value = sampleTable(zh);
    at('chest').value = '89';
    at('waist').value = '68';
    at('hips').value = '95';
    at('notice').textContent = t(
      '範例表與範例三圍。確認後按「比較相近尺碼」。修改表格會清空範例三圍。',
      'Sample chart and values. Review and compare. Editing the chart clears sample measurements.',
    );
    updateTable();
    track('size_example');
  });
  at('text').addEventListener('input', () => {
    if (sample) {
      clearNumbers();
      sample = false;
    }
    at('notice').textContent = '';
    updateTable();
  });
  for (const key of measures) at(key).addEventListener('input', () => clearResult());
  for (const key of ['kind', 'mode', 'input-unit', 'unit', 'confirm']) {
    at(key).addEventListener('change', () => {
      if (key === 'mode' || key === 'input-unit') clearNumbers();
      clearResult(key !== 'confirm');
      describe();
    });
  }
  btn('run', compare);
  window.addEventListener('pagehide', reset);
  reset();
}
