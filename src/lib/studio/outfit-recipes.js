import { SHAPES } from '../shapes.js';
import { suggestion } from './style-focus.js';

// 沿用分类器的九型与五组映射。用户在试衣间另选裤裙或穿法时，用新搭配的提示。
const fitting = {
  hourglass: ['紮好襯衫，讓牛仔褲腰頭露出。坐下後把腰側多出的布往兩邊撥開。', 'Tuck the shirt into straight jeans to show the waistband. Sit down and smooth any bunching out to the sides.'],
  top_hourglass: ['襯衫紮進腰頭後，雙手往前伸。若門襟拉開，從腰頭往上放鬆一點布料。', 'Tuck the shirt in and reach forward. Ease a little fabric out at the waist if the buttons pull.'],
  bottom_hourglass: ['把衣襬收在腰頭，讓牛仔褲側縫自然垂下。坐下時確認褲頭和臀側都舒服。', 'Tuck in the shirt and follow the seams down the jeans. Sit to check for room at both the waist and the hips.'],
  spoon: ['只紮正前方一掌寬，留長後襬。坐下再起身，看看衣襬會不會卡在高臀處。', 'Tuck a palm-width of shirt at the front and leave the back long. Sit and stand to check the hem clears the upper hip.'],
  triangle: ['前襬稍微紮進寬褲，保留後襬長度。走幾步，看看褲子在臀側是否拉出橫紋。', 'Try a front tuck with wide trousers. Leave the back long and walk a few steps to check for pulling at the hips.'],
  inverted_triangle: ['襯衫自然放下，讓寬褲接住肩線的份量。把短外套敞開，看看褲管是否垂直落下。', 'Leave the shirt untucked over wide trousers. Open the jacket and compare the width at the shoulders and hems.'],
  rectangle: ['襯衫紮進中長裙，讓兩種顏色在腰頭交會。往上拉鬆一點，試出喜歡的腰線高度。', 'Tuck the shirt into the midi skirt to mark the waist with color. Blouse it out a little to adjust where the two colors meet.'],
  diamond: ['讓襯衫自然垂放，外套敞開。坐下時確認腰間留有空間，衣襬沒有往上堆。', 'Wear the shirt loose under an open jacket. Sit down to check the hem falls freely without bunching at the waist.'],
  oval: ['襯衫不紮，讓門襟對齊牛仔褲中線。伸手拿東西後，看看衣襬能否自然落回原位。', 'Leave the shirt loose and align the buttons with the fly of the jeans. Reach forward and check that the hem falls back into place.'],
};

export function shapeRecipe(key, zh, selected = {}) {
  if (!Object.hasOwn(fitting, key)) return null;
  const { piece, aim, focus } = suggestion(SHAPES[key].group, zh, selected);
  const changed = [selected.piece, selected.aim].some(v => ['0','1','2'].includes(v));
  return { piece, aim, focus, tip: changed ? '' : fitting[key][zh ? 0 : 1] };
}

// 问卷是穿搭风格探索，不把问卷类别映射为身体测量值或 FFIT 体型。
const inspiration = {
  dramatic: ['wide', 'loose', 'line', '讓襯衫門襟順著長褲的前褶向下延伸，外套敞開，試試連續的直線。', 'Wear the jacket open over an untucked shirt. Line the buttons up with the center of the trousers for a long, clean line.'],
  soft_dramatic: ['wide', 'back', 'line', '只收正面一小段，讓後襬順著寬褲垂落。領口留一點空間，試試柔和的長線條。', 'Tuck just the center front and let the back drape over wide trousers. Open the collar for a softer line.'],
  flamboyant_natural: ['wide', 'loose', 'room', '寬褲配不紮的襯衫，袖口捲一折。伸展雙臂，確認肩背和褲管都有活動空間。', 'Try an untucked shirt and wide trousers. Roll the cuffs once and reach out to test the room across the back.'],
  natural: ['denim', 'loose', 'room', '襯衫自然放在直筒褲外，兩側衣襬拉平。坐下再站起來，看布料能否自然垂落。', 'Leave the shirt loose over straight jeans. Smooth the side seams and check the drape after sitting.'],
  soft_natural: ['wide', 'back', 'room', '前襬輕紮，兩側順著寬褲放鬆。捲起袖口，看看腰間留下多少柔和的弧度。', 'Tuck only the front into wide trousers. Loosen the sides and roll up the cuffs to frame a soft curve at the waist.'],
  dramatic_classic: ['denim', 'waist', 'line', '把衣襬整齊收進直筒牛仔褲，門襟與褲頭對齊。外套兩側保持平行。', 'Tuck the shirt neatly into straight jeans. Align the placket with the fly and keep the jacket edges parallel.'],
  classic: ['skirt', 'waist', 'break', '把襯衫均勻紮進中長裙，讓門襟對準裙頭中央。對鏡看左右是否平整。', 'Tuck the shirt evenly into a midi skirt. Center the buttons over the waistband and check both sides in the mirror.'],
  soft_classic: ['skirt', 'back', 'break', '把前襬輕輕收進裙頭，側邊放鬆，試試較柔和的腰線。', 'Tuck the center front into the skirt and ease out the sides for a softer waistline.'],
  flamboyant_gamine: ['denim', 'waist', 'break', '把襯衫紮進牛仔褲，袖口往上捲兩折。試試袖口、短外套和腰頭的長短對比。', 'Tuck in the shirt and roll the cuffs twice. Compare the short jacket line with the full length of the jeans.'],
  gamine: ['denim', 'back', 'break', '只紮前襬，保留前短後長。側身看腰頭和外套下襬形成的兩條短線。', 'Use a front tuck and leave the back long. Turn sideways to see the two short lines made by the waistband and jacket.'],
  soft_gamine: ['skirt', 'waist', 'break', '把衣襬紮進裙頭，腰側拉鬆一點。讓捲起的袖口停在腰線上方。', 'Tuck the shirt into the skirt, then ease the fabric at the sides. Bring the cuffs just above the waistband.'],
  theatrical_romantic: ['skirt', 'back', 'break', '前襬只收一小段，領口留一個小 V，試試俐落領線與柔和裙襬的對比。', 'Try a small front tuck and open the collar into a V. Compare its sharp edge with the softer line of the skirt.'],
  romantic: ['skirt', 'waist', 'break', '襯衫紮入裙頭後，兩側各拉出一點布料。轉身看看腰邊和裙襬的弧度。', 'Tuck the shirt into the skirt and ease a little fabric out on each side. Turn to see how the curves at the waist and hem work together.'],
};

export function quizRecipe(key, zh) {
  if (!Object.hasOwn(inspiration, key)) return null;
  const [piece, aim, focus, cn, en] = inspiration[key];
  return { piece, aim, focus, tip: zh ? cn : en };
}
