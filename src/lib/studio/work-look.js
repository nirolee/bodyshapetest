import { focusNote } from './style-focus.js';
import { labelFor } from './pack-options.js';

// 每個色組分別指定簡潔、休閒、晚餐的下身色和小配件色。
export const palettes = {
  forest: ['stone', 'navy', 'cocoa', 'copper'],
  sage: ['ink', 'cream', 'cocoa', 'pine'],
  blue: ['stone', 'cream', 'ink', 'copper'],
  sky: ['navy', 'stone', 'cocoa', 'ruby'],
  brick: ['ink', 'navy', 'stone', 'cocoa'],
  berry: ['navy', 'cream', 'ink', 'ruby'],
  lilac: ['ink', 'navy', 'cream', 'plum'],
  gold: ['navy', 'cream', 'cocoa', 'pine'],
  cream: ['cocoa', 'navy', 'ink', 'ruby'],
  ink: ['stone', 'navy', 'cream', 'copper'],
  grey: ['navy', 'cream', 'ink', 'pine'],
  sand: ['ink', 'cream', 'navy', 'pine'],
};
export const tones = {
  cream: ['#efe9d8', '暖白', 'Ivory'],
  stone: ['#bcad99', '燕麥', 'Oat'],
  cocoa: ['#664537', '可可棕', 'Cocoa'],
  navy: ['#30445d', '海軍藍', 'Navy'],
  ink: ['#34373d', '炭灰', 'Charcoal'],
  copper: ['#b47951', '古銅', 'Copper'],
  ruby: ['#7f303d', '酒紅', 'Wine'],
  plum: ['#6b4b69', '梅紫', 'Plum'],
  pine: ['#28594e', '深綠', 'Pine'],
};

export function workLook(s,zh) {
  const t=(cn,en)=>zh?cn:en;
  const palette=palettes[s.tone];
  const base=tones[palette[0]];
  const hems={
    waist:t('整理前襬，讓腰頭露出，坐下後再放鬆兩側。','Show the waistband and release the sides after sitting down.'),
    back:t('前面只收一掌寬，後襬自然放長。','Bring up a palm-width of the front and keep the back long.'),
    loose:t('上衣不紮，順平兩側衣縫。','Leave the top loose and smooth both side seams.'),
  };
  const pieces=[base[zh?1:2]+(zh?'':' ')+labelFor('piece',s.piece,zh),
    s.shoes==='sneakers'?t('球鞋','Sneakers'):t('平底鞋','Flats'),
    s.layer==='jacket'?t('短外套','Short jacket'):t('側背包','Shoulder bag')];
  return {
    kind:s.piece, casual:s.shoes==='sneakers', coat:s.layer==='jacket',
    base:{hex:base[0]}, accent:{hex:tones[palette[3]][0]},
    pieces:pieces.join(' · '),
    tips:[hems[s.aim],focusNote(s.focus,0,zh)].filter(Boolean).join(' '),
  };
}
