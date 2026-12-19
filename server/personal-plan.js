// 只在 Astro 的範例頁建置和已確認付款的 Functions 中執行。搭配文字不進入瀏覽器端的選款程式。
import { labelFor, readChoices, shades } from '../src/lib/studio/pack-options.js';

// 每個色組分別指定簡潔、休閒、晚餐的下身色和小配件色。
const palettes = {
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
const tones = {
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
const cuts = {
  denim: [
    '直筒牛仔褲',
    'Straight jeans',
    '保留褲管原來的直線，太長就把褲腳向內摺一折。',
    'Keep the leg straight. Turn excess length inward for a clean hem.',
  ],
  wide: [
    '寬褲',
    'Wide trousers',
    '撫平前褶，從側面看褲管是否自然垂下。',
    'Smooth the front pleats and check the drape from the side.',
  ],
  skirt: [
    '中長裙',
    'Midi skirt',
    '把側縫轉正，走兩步確認裙身沒有黏在上衣上。',
    'Line up the side seams. Take two steps and check the skirt clears the top.',
  ],
  chinos: [
    '休閒長褲',
    'Chinos',
    '讓前袋平貼，褲腳剛好碰到鞋面。',
    'Settle the front pockets flat and let the hem skim the shoe.',
  ],
};
const occasions = [
  ['通勤', 'Work', '讓肩線和下襬更俐落', 'A clean line for work'],
  ['週末', 'Weekend', '走動時留一點空間', 'Room to move'],
  ['聚餐', 'Dinner', '用一個小細節收尾', 'One focal point for dinner'],
];
const fitting = [
  [
    '坐進椅子再站起來。腰間若堆起一團，把多出的布往兩側攤平。',
    'Sit down, then stand. If the waist bunches, smooth excess fabric out to the sides.',
  ],
  [
    '往前伸手拿東西，再走十步。若衣襬往上跑，放鬆肩背的布料。',
    'Reach forward and walk ten steps. Release a little fabric at the back if the hem rides up.',
  ],
  [
    '側身坐下，確認下襬沒有卡在椅背，手提包也不會勾到上衣。',
    'Sit sideways and check that the back hem clears the seat and the bag does not catch on the top.',
  ],
];

export function personalPlan(raw, lang) {
  const s = readChoices(raw);
  if (!s || !['en', 'zh'].includes(lang)) throw new TypeError('Invalid options');
  const zh = lang === 'zh';
  const say = (cn, en) => (zh ? cn : en);
  const name = (k) => labelFor(k, s[k], zh);
  const at = (arr, index = 0) => arr[index + (zh ? 0 : 1)];
  const topLabel = zh || s.top === 'tee' ? name('top') : name('top').toLowerCase();
  const topName = name('tone') + say('', ' ') + topLabel;
  const topHex = shades.find((row) => row[0] === s.tone)[1];
  const palette = palettes[s.tone];
  const color = (k) => ({ hex: tones[k][0], name: at(tones[k], 1) });
  const trim = color(palette[3]);
  // 第一套以客人選的下身為主，另外兩套換輪廓，並提供保留原下身的替換方式。
  const sequence = {
    denim: ['denim', 'wide', 'chinos'],
    wide: ['wide', 'denim', 'chinos'],
    skirt: ['skirt', 'denim', 'wide'],
    chinos: ['chinos', 'denim', 'wide'],
  }[s.piece];
  const fabricNotes = {
    shirt: [
      say(
        '把門襟對齊下身中線，袖口只反摺一次。',
        'Center the placket over the waistband and fold each cuff back once.',
      ),
      say(
        '長袖捲到手肘下方，短袖則把袖口攤平，方便活動。',
        'Roll long sleeves to just below the elbow or smooth the edge of a short sleeve.',
      ),
      say(
        '把領尖順平，解開最上方一顆扣子，留一道窄窄的 V 線。',
        'Smooth the collar points and open the top button for a narrow V.',
      ),
    ],
    knit: [
      say(
        '把肩縫拉回肩頭，羅紋下襬攤平，避免腰頭堆太厚。',
        'Center the shoulder seams and flatten the ribbed edge to reduce bulk.',
      ),
      say('將袖口輕推到前臂，保留一點蓬鬆感。', 'Push the cuffs up the forearm and leave the sleeves soft.'),
      say(
        '把領口整理成平順弧線，移開會勾線的尖角飾品。',
        'Smooth the neckline into a clean curve and avoid sharp accessories that can snag the knit.',
      ),
    ],
    tee: [
      say('讓兩側肩縫落在同一高度，領口整理平貼。', 'Level the shoulder seams and smooth the neckband flat.'),
      say(
        '將兩側袖邊各捲一小折，袖口和上臂之間留一點空間。',
        'Turn each sleeve edge up once and keep a little air around the arm.',
      ),
      say(
        '整理領口與袖線，讓圖案或胸前口袋完整露出。',
        'Smooth the neckline and sleeves so the print or chest pocket stays visible.',
      ),
    ],
  }[s.top];
  const hem = {
    waist: [
      say(
        '從前中線開始整理腰頭，左右各放鬆兩指寬。',
        'Start at the center front and release two fingers of fabric on each side.',
      ),
      say(
        '把前襬收短到腰頭，兩側稍微放鬆，方便坐下。',
        'Bring the front hem to the waistband and loosen the sides for sitting.',
      ),
      say(
        '把下襬整理在腰頭同一高度，側身檢查腰線。',
        'Keep the hem level with the waistband and check the line from the side.',
      ),
    ],
    back: [
      say(
        '只收正面一掌寬，側縫開始往後自然放長。',
        'Bring up a palm-width at center front and let both side seams fall toward the back.',
      ),
      say(
        '前襬靠一側略收，後襬完整放下。',
        'Lift one side of the front slightly and leave the back at full length.',
      ),
      say(
        '前中線露出一小段腰頭，背面維持平順弧線。',
        'Show a sliver of waistband in front and keep a smooth curve across the back.',
      ),
    ],
    loose: [
      say(
        '下襬自然放下，拉直兩側衣縫，讓前面沒有橫向皺褶。',
        'Leave the hem out. Straighten the side seams to remove horizontal creases.',
      ),
      say(
        '把上衣輕輕向外拉開再放手，讓它離開下身自然垂落。',
        'Lift the top away from the waistband and release it so it hangs freely.',
      ),
      say(
        '保留完整衣長，對鏡整理兩側下襬到相同高度。',
        'Keep the full length and level the two sides in the mirror.',
      ),
    ],
  }[s.aim];
  const plans = sequence.map((kind, i) => {
    const cut = cuts[kind],
      base = color(palette[i]);
    const casual = s.shoes === 'sneakers' || (s.shoes === 'both' && i === 1);
    const foot = casual ? say('簡單球鞋', 'low-profile sneakers') : say('平底鞋', 'flats');
    const coat = i === 0 && s.layer === 'jacket';
    const detail =
      i === 0
        ? coat
          ? say(
              '把外套敞開，讓上衣顏色留在中間。',
              'Wear the jacket open, with the top color visible down the center.',
            )
          : say('讓上衣自己當主角，肩背包放在身側。', 'Keep the top in view and carry your bag at the side.')
        : i === 1
          ? say(
              '換成能空出雙手的小斜背包，背帶不要壓住領口。',
              'Try a compact crossbody and move the strap clear of the neckline.',
            )
          : say(
              '把小配件集中在手邊，手錶或小包擇一就好。',
              'Keep one accent at the wrist or in your hand. Pick a watch or a small bag.',
            );
    const swap =
      i === 0
        ? coat
          ? say(
              '不想穿外套時，保留同一條下身，讓鞋子和包包的深淺接近。',
              'Skip the jacket, keep the bottom and match the lightness of your shoes and bag.',
            )
          : say(
              '沒有同色下身時，取衣櫥裡深淺最接近的一件，保留俐落褲線或裙線。',
              'Use the closest light or dark bottom you own and keep its outline clean.',
            )
        : say(
            '沒有' +
              at(cut) +
              '時，就用第一套的' +
              name('piece') +
              '，' +
              (i === 1 ? '改背休閒包，放鬆肩線。' : '保留同一雙鞋，換成手拿小包。'),
            'No ' +
              at(cut).toLowerCase() +
              '? Reuse the ' +
              name('piece').toLowerCase() +
              ' from the first look. ' +
              (i === 1
                ? 'Switch to a casual bag and relax the shoulders.'
                : 'Keep the shoes and carry a small clutch.'),
          );
    const accessory =
      i === 0
        ? coat
          ? say('短外套', 'short jacket')
          : say('側背包', 'shoulder bag')
        : i === 1
          ? say('斜背包', 'crossbody')
          : say('小手拿包', 'clutch');
    const accent = i === 1 ? color('cream') : trim;
    return {
      when: at(occasions[i]),
      headline: at(occasions[i], 2),
      kind,
      bottom: base.name + say('', ' ') + (zh ? at(cut) : at(cut).toLowerCase()),
      shoe: foot,
      casual,
      accessory,
      coat,
      accent,
      base,
      bag: i === 1 ? 'crossbody' : i === 2 ? 'clutch' : 'shoulder',
      colors: [{ hex: topHex, name: name('tone') }, base, accent],
      why:
        i === 0
          ? say(
              '用' + base.name + '色把視線從上衣帶到下身。配件用' + accent.name + '色點一下就夠了。',
              'Anchor the top with ' +
                base.name.toLowerCase() +
                ' below. Repeat ' +
                accent.name.toLowerCase() +
                ' in one small detail.',
            )
          : i === 1
            ? say(
                '用' + base.name + '色下身和淺色小配件，讓' + name('tone') + '上衣有呼吸感。',
                'Pair the ' +
                  name('tone').toLowerCase() +
                  ' top with ' +
                  base.name.toLowerCase() +
                  ' and a light accessory for a relaxed contrast.',
              )
            : say(
                '桌邊坐下時，讓' + name('tone') + '上衣和' + accent.name + '色小配件同時出現在視線裡。',
                'When seated, bring a ' +
                  accent.name.toLowerCase() +
                  ' accent into view beside the ' +
                  name('tone').toLowerCase() +
                  ' top.',
              ),
      steps: [fabricNotes[i], hem[i], at(cut, 2), detail],
      swap,
      fit:
        at(fitting[i]) +
        (i === 1
          ? say('', ' ') +
            (casual
              ? say('確認下身不會勾到鞋帶。', 'Check that the hem clears the laces.')
              : say('檢查下襬沒有捲到鞋底下。', 'Keep the hem clear of the soles.'))
          : ''),
    };
  });
  return { version: 1, lang, choices: s, topName, topHex, aim: name('aim'), plans };
}
