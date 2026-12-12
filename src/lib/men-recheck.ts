import { classifyMale } from './body-shape.js';
import { MALE, MALE_ZH } from './shapes.js';
import { EVENTS, track } from './analytics.js';

type Measurements = { chest: number; waist: number; hips: number };
type Part = keyof Measurements;
const labels = {
  en: { chest: 'chest', waist: 'waist', hips: 'hips' },
  zh: { chest: '胸圍', waist: '腰圍', hips: '臀圍' },
};

/** 两次读数仅存在当前结果区。不会覆盖原表，也不进入分享链接或下载。 */
export function mountRecheck(node: HTMLElement, original: Measurements, field: string,
  inInches: boolean, lang: 'zh' | 'en', clearAll: () => void) {
  if (!Object.hasOwn(labels[lang], field)) return;
  const zh = lang === 'zh';
  const key = field as Part;
  const name = labels[lang][key];
  const unit = inInches ? (zh ? '吋' : 'in') : (zh ? '公分' : 'cm');
  const factor = inInches ? 2.54 : 1;
  const fmt = (cm: number) => `${+(cm / factor).toFixed(6)} ${unit}`;
  const defs = zh ? MALE_ZH : MALE;
  const first = classifyMale(original);
  const oldText = fmt(original[key]);
  node.innerHTML = `<button type="button" class="btn plain re-open" aria-expanded="false">
      ${zh ? '只複測' + name : 'Recheck your ' + name}</button>
    <div class="re-panel" hidden>
      <p>${zh ? '保留另外兩項，只要再量一次' + name + '。第一次為 ' + oldText + '。' :
        'Keep the other two readings. Your first ' + name + ' measurement was ' + oldText + '.'}</p>
      <div class="re-row"><label>${zh ? '第二次' + name : 'Second ' + name + ' reading'} (${unit})
        <input type="number" step="any" inputmode="decimal" autocomplete="off" required />
      </label>
      <button type="button" class="btn re-compare">${zh ? '比較兩次' : 'Compare readings'}</button></div>
      <p role="alert" class="bsc-err" hidden></p>
      <div class="re-out" role="status" aria-live="polite"></div>
      <small>${zh ? '第二次讀數只留在本頁。下方分享及下載仍使用第一次結果。' :
        'This second reading stays on this page. Sharing and downloads use your first result.'}</small>
      <button type="button" class="re-clear">${zh ? '清空全部尺寸' : 'Clear all measurements'}</button>
    </div>`;
  const open = node.querySelector<HTMLButtonElement>('.re-open')!;
  const panel = node.querySelector<HTMLElement>('.re-panel')!;
  const output = node.querySelector<HTMLElement>('.re-out')!;
  const input = node.querySelector<HTMLInputElement>('input')!;
  const error = node.querySelector<HTMLElement>('[role=alert]')!;
  let started = false, completed = false;
  function reset() {
    output.replaceChildren();
    error.hidden = true;
    input.removeAttribute('aria-invalid');
  }
  open.onclick = () => {
    panel.hidden = !panel.hidden;
    open.setAttribute('aria-expanded', String(!panel.hidden));
    if (panel.hidden) return;
    if (!started) track(EVENTS.recheckStart);
    started = true;
    input.focus();
  };
  function compare() {
    reset();
    const cm = input.valueAsNumber * factor;
    if (!Number.isFinite(cm) || cm < 45 || cm > 220) {
      error.textContent = inInches
        ? (zh ? '請填寫約 17.72 至 86.61 吋的數字。' : 'Enter a value between about 17.72 and 86.61 inches.')
        : (zh ? '請填寫 45 至 220 公分的數字。' : 'Enter a value from 45 to 220 cm.');
      error.hidden = false;
      input.setAttribute('aria-invalid', 'true');
      input.focus();
      return;
    }
    const second = classifyMale({ ...original, [key]: cm });
    const text = first === second ? (zh ? '分類相同' : 'Same category') : (zh ? '分類改變' : 'Category changed');
    output.innerHTML = `<div class="re-pair">
      <div>${zh ? '第一次' : 'First'} · ${oldText}<b>${defs[first].name}</b></div>
      <div>${zh ? '第二次' : 'Second'} · ${fmt(cm)}<b>${defs[second].name}</b></div>
    </div><p><strong>${text}${zh ? '。' : '.'}</strong> ${defs[second].def}</p>`;
    if (!completed) track(EVENTS.recheckComplete);
    completed = true;
  }
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); compare(); }
  });
  input.addEventListener('input', reset);
  node.querySelector<HTMLButtonElement>('.re-compare')!.onclick = compare;
  node.querySelector<HTMLButtonElement>('.re-clear')!.onclick = clearAll;
}
