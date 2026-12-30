import { readChoices, samplePack } from './pack-options.js';

// 兼容原先的 #plan 和 #choose 链接。仅接受穿搭选项，绝不把体型、答案或尺寸带到结账页。
export const shirtTones = ['cream', 'sky', 'forest'];

export function choicesFromEntry(hash) {
  if (typeof hash !== 'string') return null;
  const plan = hash.match(/^#plan=(denim|wide|chinos|skirt)\.(waist|back|loose)\.(room|line|break)(?:\.(sky|forest))?$/);
  if (plan) return readChoices({
    ...samplePack, top: 'shirt', piece: plan[1], aim: plan[2], focus: plan[3], tone: plan[4] || 'cream',
  });
  const pick = hash.match(/^#choose=(denim|wide|chinos|skirt)\.(waist|back|loose)(?:\.(shirt)(?:\.(sky|forest))?)?$/);
  if (!pick) return null;
  return readChoices({
    ...samplePack, piece: pick[1], aim: pick[2],
    ...(pick[3] ? { top: 'shirt', tone: pick[4] || 'cream' } : {}),
  });
}

// 样卡和试搭页读取同一条链接，保证衣物、穿法、配色与可编辑选项一致。
export function shirtEntry({ piece, aim, focus }, tone, zh) {
  if (!shirtTones.includes(tone)) return null;
  const base = focus ? '#plan=' + [piece, aim, focus].join('.') : '#choose=' + [piece, aim, 'shirt'].join('.');
  const hash = base + (tone === 'cream' ? '' : '.' + tone);
  const choices = choicesFromEntry(hash);
  if (!choices || choices.piece !== piece || choices.aim !== aim || choices.focus !== focus || choices.tone !== tone) return null;
  return { href: (zh ? '/zh' : '') + '/style-pack/' + hash, choices };
}
