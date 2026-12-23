// 結帳與搭配只用明確列舉的選項。此處是收銀頁、服務端及預覽共同使用的定價。
import { focusOptions } from './style-focus.js';
export const OFFER = Object.freeze({ key: 'body-three-looks-v1', amount: '4.90', cents: 490, currency: 'USD' });
export const shades = [
  ['forest', '#206254', '松綠', 'Forest'],
  ['blue', '#38547c', '藍色', 'Blue'],
  ['brick', '#ab493b', '磚紅', 'Brick'],
  ['cream', '#f0e7d7', '米白', 'Ivory'],
  ['ink', '#302f35', '黑灰', 'Charcoal'],
  ['sand', '#b79065', '駝色', 'Camel'],
  ['berry', '#a76084', '莓粉', 'Berry'],
  ['lilac', '#8175a4', '紫色', 'Violet'],
  ['gold', '#ca9530', '暖黃', 'Gold'],
  ['sage', '#849667', '草綠', 'Sage'],
  ['sky', '#91bdd4', '淺藍', 'Sky blue'],
  ['grey', '#979899', '淺灰', 'Grey'],
];
export const packOptions = {
  top: [
    ['tee', 'T 恤', 'T-shirt'],
    ['shirt', '襯衫', 'Button-up shirt'],
    ['knit', '針織上衣', 'Knit top'],
  ],
  tone: shades.map(([id, , cn, en]) => [id, cn, en]),
  piece: [
    ['denim', '直筒牛仔褲', 'Straight jeans'],
    ['wide', '寬褲', 'Wide trousers'],
    ['skirt', '中長裙', 'Midi skirt'],
    ['chinos', '休閒長褲', 'Chinos'],
  ],
  aim: [
    ['waist', '露出腰線', 'Define the waist'],
    ['back', '留住後襬', 'Keep the back long'],
    ['loose', '不想紮', 'No tuck'],
  ],
  layer: [
    ['jacket', '有外套', 'Jacket available'],
    ['none', '單穿就好', 'No jacket'],
  ],
  shoes: [
    ['both', '兩種都有', 'Both pairs'],
    ['sneakers', '只穿球鞋', 'Sneakers only'],
    ['flats', '只穿平底鞋', 'Flats only'],
  ],
};
export const samplePack = Object.freeze({
  top: 'tee',
  tone: 'forest',
  piece: 'wide',
  aim: 'back',
  layer: 'jacket',
  shoes: 'both',
});
const keys = Object.keys(packOptions);
export function readChoices(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input) || Object.keys(input).length !== keys.length + Number(Object.hasOwn(input,'focus')))
    return null;
  const out = {};
  for (const k of keys) {
    if (!Object.hasOwn(input, k) || !packOptions[k].some(([name]) => name === input[k])) return null;
    out[k] = input[k];
  }
  // Preserve old orders and their exact serialized six-field representation.
  if (Object.hasOwn(input,'focus')) {
    if (!focusOptions.some(([value])=>value===input.focus)) return null;
    if (input.focus !== 'auto') out.focus=input.focus;
  }
  return out;
}
export function labelFor(group, id, zh) {
  return packOptions[group].find((entry) => entry[0] === id)?.[zh ? 1 : 2] || '';
}
// 平鋪上衣預覽只取中心區域的中位色，避開邊緣陰影，可手動改選。
export function nearestShade(rgba) {
  const channels = [[], [], []];
  for (let i = 0; i + 3 < rgba.length; i += 4) {
    if (rgba[i + 3] < 160) continue;
    for (let j = 0; j < 3; j++) channels[j].push(rgba[i + j]);
  }
  if (channels[0].length < 8) return null;
  const rgb = channels.map((xs) => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]);
  const score = ([, hex]) =>
    rgb.reduce((n, c, i) => n + (c - parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) ** 2, 0);
  return [...shades].sort((a, b) => score(a) - score(b))[0][0];
}
