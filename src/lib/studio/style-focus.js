// Only outfit preferences cross pages. Never serialize measurements or shape names.
export const focusOptions = [
  ['auto', '沿用基本搭法', 'Standard styling'],
  ['line', '延伸直線', 'Vertical lines'],
  ['break', '強調腰線', 'Waist contrast'],
  ['room', '保留下身空間', 'Room to move'],
];
const ideas = {
  hourglass: ['denim','waist','break','以腰線為起點，試試直筒褲和短一點的前襬。','Start with straight jeans and a shorter front hem to trace the waist.'],
  pear: ['wide','back','room','先試寬褲，前面露一點腰頭，後面留長。走幾步看看臀側有沒有拉紋。','Try wide trousers with a little waistband visible in front and a longer back. Walk and check for pulling at the hips.'],
  rectangle: ['skirt','waist','break','試試中長裙，把前襬收在腰頭，和自然垂放時的比例比較。','Try a midi skirt. Compare a defined waistband with a loose top.'],
  apple: ['denim','loose','line','讓襯衫自然垂下，沿著門襟和直筒褲的縫線看整體比例。','Leave the shirt loose and follow the vertical line from the placket to the straight jeans.'],
  'inverted-triangle': ['wide','loose','room','讓肩線自然落下，再用寬褲增加下身的份量。','Let the shoulders settle, then compare the extra volume of wide trousers.'],
};
export function suggestion(group,zh,selected={}) {
  if (!Object.hasOwn(ideas,group)) return null;
  const [piece,aim,focus,cn,en]=ideas[group];
  const savedPiece=['denim','wide','skirt'].find((_,i)=>String(i)===selected.piece);
  const savedAim=['waist','back','loose'].find((_,i)=>String(i)===selected.aim);
  const tip=savedPiece || savedAim
    ? (zh?'已保留你選的穿法或下身。試搭時可以更改建議的穿搭重點。':'Your selection is kept. You can change the suggested styling focus in the preview.')
    : (zh?cn:en);
  return {piece:savedPiece || piece,aim:savedAim || aim,focus,tip};
}

const notes = {
  line:[
    ['讓上衣中心和下身中線對齊，從正面看兩條線是否接續。','Align the middle of your top with the center of the bottom. Check the line in a mirror.'],
    ['讓鞋和下身的深淺接近，走動時觀察腳踝處的色塊。','Try similar tones for shoes and bottoms. Watch the color break at the ankles as you walk.'],
    ['將包靠在身側，讓正面保留一條完整的直線。','Hold your bag at your side to keep the vertical line clear.'],
  ],
  break:[
    ['比較上衣與下身的明暗交界，選擇你喜歡的腰線高度。','Use the color boundary between the two pieces to try a higher or lower waistline.'],
    ['把袖口往上挪至手肘附近，看看腰部兩側是否更清楚。','Move your sleeves toward the elbows and compare how much of the waist is visible.'],
    ['將包放在腰線下方，坐下時確認配件沒有遮住上下身的交界。','Keep the bag below the waist so it does not cover the color break when seated.'],
  ],
  room:[
    ['坐下再站起來。若臀側出現橫向拉紋，換一件臀圍餘量較多的下身。','Sit and stand. If horizontal lines pull across the hips, try more ease through the seat.'],
    ['跨上台階，確認大腿前側有活動空間，下襬不會勾住鞋面。','Step up onto a stair. Check for room through the thighs and clearance above your shoes.'],
    ['讓包避開臀部最寬處，轉身看下身布料能否自然垂落。','Move your bag clear of the fullest part of the hips and turn to check the drape.'],
  ],
};
export function focusNote(focus,index,zh) {
  return Object.hasOwn(notes,focus) ? notes[focus][index][zh?0:1] : '';
}
export function plannerLink(group,zh,selected={}) {
  const pick=suggestion(group,zh,selected);
  return pick ? (zh?'/zh':'')+'/style-pack/#plan='+[pick.piece,pick.aim,pick.focus].join('.') : '';
}
export function focusLabel(focus,zh) {
  return focusOptions.find(x=>x[0]===focus)?.[zh?1:2] || '';
}
