import { MALE, MALE_ZH } from '../shapes.js';
import { wardrobeWords } from './looks.js';
import { studioEvent } from './events.js';
import { observeOffer } from './lookbook.js';
import { createResultSample } from './result-outfit.js';

// 照片示範和試衣工具共用同一組褲款、穿法索引。傳到樣卡的只有衣服選項。
const outfits = {
  trapezoid: {
    piece: 2,
    aim: 0,
    cue: ['襯衫紮進休閒長褲，把腰側多出的布往後收。抬手試試肩背能否自在活動。', 'Tuck the shirt into chinos and smooth excess fabric toward the back. Reach up to check for room at the shoulders.'],
    zh: [
      '把褲頭露出來，看看腰線落在哪裡',
      '把襯衫紮進卡其褲，抬手一次讓布料鬆開。胸腰差較大時，可以從兩側把多出的布往後收。',
      '坐下再起身，確認前襟沒有被拉開，背後也沒有整片鼓起。',
    ],
    en: [
      'See where the waistband sits',
      'Tuck the shirt into chinos and reach up to release a little fabric. With a pronounced chest-to-waist taper, smooth the extra cloth towards your back.',
      'Sit down, then stand. Check the buttons for pulling and the back for bunching.',
    ],
  },
  inverted_triangle: {
    piece: 1,
    aim: 2,
    cue: ['保留襯衫全長，讓寬褲平衡肩線。雙臂往前伸，試試外套背部會不會拉緊。', 'Leave the shirt untucked and balance the shoulder line with wide trousers. Reach forward to check the back of the jacket.'],
    zh: [
      '敞開襯衫，試試寬褲的份量',
      '胸圍比臀圍大時，試著用白 T 打底，讓襯衫兩側自然垂下。看敞開的前襟與寬褲哪種比例更合你意。',
      '雙手向前伸，確認肩背能活動。如果袖窿卡住，換一件肩背較寬鬆的襯衫再比。',
    ],
    en: [
      'Compare an open layer with wide trousers',
      'For a fuller chest relative to the hips, try a white tee under the shirt. See how two open edges line up with the wide trouser legs.',
      'Reach forward. If the armholes pinch, compare a shirt with more room across the back.',
    ],
  },
  rectangle: {
    piece: 0,
    aim: 0,
    cue: ['把襯衫紮進直筒牛仔褲，露出腰頭，再把兩側放鬆一點，試試腰線的高低。', 'Tuck the shirt into straight jeans to mark the waist. Ease the sides up a little to adjust the line.'],
    zh: [
      '用牛仔褲腰頭分出上下身',
      '胸臀圍相近時，把同一件襯衫紮進直筒牛仔褲，對照自然放下的下襬。注意兩種穿法的視覺分界落在哪裡。',
      '往上輕拉一點布料。喜歡更放鬆的線條，也可以只紮最前面。',
    ],
    en: [
      'Use the jeans to mark the waist',
      'When chest and hip measurements are close, try tucking the same shirt into straight jeans. Compare where the shirt ends in each look.',
      'Ease a small amount of fabric above the waistband. Try just the front if you prefer a softer line.',
    ],
  },
  triangle: {
    piece: 0,
    aim: 1,
    cue: ['正面只紮一掌寬，兩側留長。坐下時看看牛仔褲口袋和衣襬是否平順。', 'Tuck a palm-width of shirt into the front of the jeans and leave the sides long. Sit down to check the pockets lie flat.'],
    zh: [
      '只紮前面，留住兩側的長度',
      '臀圍比胸圍大時，試著把門襟附近的一小段紮進牛仔褲。從正面看褲頭，再側身看衣襬是否停在臀部最寬處。',
      '走幾步再坐下。若下襬往上跑，把兩側再放鬆一點。',
    ],
    en: [
      'Keep length at the sides with a front tuck',
      'With fuller hips, tuck just the shirt placket into your jeans. Check the waistband from the front and the hem at the fullest part of your seat from the side.',
      'Walk and sit down. If the hem rides up, let out a little more fabric on both sides.',
    ],
  },
  oval: {
    piece: 2,
    aim: 2,
    cue: ['襯衫留在褲頭外，短外套敞開。坐下彎腰綁鞋帶，確認腰間還有活動空間。', 'Leave the shirt out over chinos and open the jacket. Sit and lean forward to check the room at the waist.'],
    zh: [
      '先看坐下時腰腹有沒有空間',
      '想在腰腹留多一點活動空間，可以把襯衫打開，裡面穿素 T，搭配卡其褲。比較扣起與敞開時衣襟的垂墜。',
      '坐下、彎腰綁鞋帶。檢查褲頭是否舒服，內搭會不會往上捲。',
    ],
    en: [
      'Check room at the waist while seated',
      'To allow movement at the waist, wear the shirt open over a plain tee with chinos. Compare the drape of the buttoned and open fronts.',
      'Sit and bend to tie your shoes. Check the waistband for pressure and the tee for rolling.',
    ],
  },
};
export function mensLook(key, zh) {
  if (!Object.hasOwn(outfits, key)) throw new TypeError('Unknown menswear example');
  const choice = outfits[key];
  const { piece, aim } = choice;
  const [title, change, check] = zh ? choice.zh : choice.en;
  const words = wardrobeWords(zh, true);
  const pair = ['denim', 'wide', 'chinos'][piece];
  const goal = ['waist', 'back', 'loose'][aim];
  return {
    title,
    recipe: { piece: pair, aim: goal, tip: choice.cue[zh ? 0 : 1] },
    change,
    check,
    piece,
    aim,
    name: (zh ? MALE_ZH : MALE)[key].name,
    garment: words.labels[piece],
    wear: words.captions[aim],
    alt: zh
      ? '同款襯衫搭配' + words.labels[piece] + '，左圖自然放下，右圖' + words.captions[aim]
      : 'Same shirt with ' +
        words.labels[piece].toLowerCase() +
        '. Untucked on the left. ' +
        words.captions[aim] +
        ' on the right.',
    image: '/menswear/' + key.replace('_', '-') + '.webp',
    photo: '/menswear/' + (key === 'trapezoid' ? 'chinos' : key.replace('_', '-')) + '-full.webp',
    studio: (zh ? '/zh' : '') + '/men/#shirt=' + pair + '.' + goal,
    pack: (zh ? '/zh' : '') + '/style-pack/#choose=' + pair + '.' + goal + '.shirt',
  };
}

export function initMensLooks(root, zh) {
  const holder = root.querySelector('[data-looks-home]');
  if (!holder) return;
  const panel = holder.querySelector('#men-looks');
  const initial = holder.dataset.looksHome;
  const elem = (part) => panel.querySelector('[data-look-' + part + ']');
  const buttons = panel.querySelectorAll('[data-look-type]');
  const image = elem('image');
  const lineArt = elem('diagram');
  const detail = elem('detail');
  let result = null;
  let selected = null;
  const sample = elem('sample');
  const seen = new Set();
  function once(action) {
    if (seen.has(action)) return;
    seen.add(action);
    studioEvent(action);
  }
  // 本次测量的通勤样卡独立于可切换的男装示范。切回本人结果时沿用选好的衬衫色。
  let resultLink = '';
  const card = createResultSample(zh, {
    onLink(href) {
      resultLink = href;
      if (selected === result) elem('pack').href = href;
    },
    onOffer: () => once('mens_result_pack_view'),
    onOpen() {
      once('mens_result_pack_open');
      studioEvent('mens_pack_preview');
    },
  });
  let stopResultView, stopSampleView;
  // 同一面板先是示範，再移到測量結果。切換到其他示範時不累計結果曝光時間。
  function watchResult() {
    stopResultView?.();
    if (selected === result && !seen.has('mens_result_pack_view'))
      stopResultView = observeOffer(elem('pack'), 'mens_result_pack_view', once);
  }
  sample.addEventListener('toggle', () => {
    stopSampleView?.();
    if (!sample.open) return;
    once('mens_sample_open');
    if (selected === result) once('mens_result_sample_open');
    if (!seen.has('mens_sample_view'))
      stopSampleView = observeOffer(elem('swatch'), 'mens_sample_view', once);
  });
  // 全身照載入失敗時，保留同一穿法的線稿。
  function useDiagram() {
    if (!selected || image.getAttribute('src') === lineArt.getAttribute('src')) return;
    image.src = lineArt.getAttribute('src');
    detail.hidden = true;
  }
  image.addEventListener('error', useDiagram);
  function select(key) {
    if (!Object.hasOwn(outfits, key)) return;
    selected = key;
    panel.dataset.fromResult = String(key === result);
    const look = mensLook(key, zh);
    for (const button of buttons)
      button.setAttribute('aria-pressed', String(button.dataset.lookType === key));
    for (const field of ['title', 'change', 'check', 'garment', 'wear'])
      elem(field).textContent = look[field];
    elem('label').textContent =
      look.name +
      (key === result ? (zh ? ' · 你的結果' : ' · Your result') : zh ? ' · 示範' : ' · Example');
    image.alt = look.alt;
    lineArt.alt = look.alt;
    lineArt.src = look.image;
    detail.open = false;
    detail.hidden = false;
    if (image.getAttribute('src') !== look.photo) image.src = look.photo;
    if (image.complete && !image.naturalWidth) useDiagram();
    if (elem('studio')) elem('studio').href = look.studio;
    elem('pack').href = selected === result && resultLink ? resultLink : look.pack;
    for (const action of panel.querySelectorAll('[data-try-look]')) {
      action.dataset.tryLook = String(look.aim);
      action.dataset.tryPiece = String(look.piece);
    }
    elem('back').hidden = !result || selected === result;
  }
  panel.querySelector('[data-look-controls]').hidden = false;
  panel.addEventListener('click', (event) => {
    const btn = event.target.closest('[data-look-type],[data-look-back]');
    if (btn) {
      const key = btn.dataset.lookType || result;
      if (key !== selected) {
        select(key);
        watchResult();
        studioEvent('mens_look_switch');
      }
      if (btn === elem('back')) panel.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
    }
    if (event.target.closest('[data-look-pack]')) {
      studioEvent('mens_pack_preview');
      if (selected === result) once('mens_result_pack_open');
      if (sample.open) once('mens_sample_continue');
    }
  });
  const diagram = root.querySelector('[data-tape-map]');
  root.querySelector('form').addEventListener('focusin', (event) => {
    if (['chest', 'waist', 'hips'].includes(event.target.name)) diagram.dataset.current = event.target.name;
  });
  select(initial);
  observeOffer(elem('pack'), 'mens_pack_view');
  return {
    show(key, target) {
      card.clear();
      resultLink = '';
      result = key;
      select(key);
      const sampleHolder = document.createElement('div');
      sampleHolder.dataset.outfitHolder = '';
      target.append(sampleHolder, panel);
      card.show(sampleHolder, mensLook(key, zh).recipe);
      watchResult();
      studioEvent('mens_look_result');
    },
    clear() {
      if (!result) return;
      card.clear();
      resultLink = '';
      result = null;
      select(initial);
      holder.append(panel);
      watchResult();
    },
  };
}
