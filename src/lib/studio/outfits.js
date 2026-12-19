import { wardrobeWords, styles } from './looks.js';

export const basics = ['tee', 'coat', 'knit', 'scarf', 'flat'];

export function buildLookbook(state, owned) {
  const { zh, aim, piece, mens, fabric } = state;
  const t = (cn, en) => (zh ? cn : en);
  const w = wardrobeWords(zh, mens, Boolean(fabric));
  const [tee, coat, knit, scarf, flat] = basics.map((k) => owned.has(k));
  const loose = aim === 2;
  const whiteTee = t('白色短袖', 'white tee'),
    shirt = t('米白襯衫', 'cream shirt');
  const trainers = t('淺色運動鞋', 'light sneakers');
  const shoes = flat ? t('深色平底鞋', 'dark flats') : trainers;
  const shoe = flat ? 'flat' : 'sneaker';
  const officeTee = loose && tee && coat;
  const office = loose ? (tee && !coat ? 'open' : 'fold') : styles[aim];
  const casual = loose ? 'fold' : styles[aim];
  const bottom = w.items[piece];
  const base = t('米白襯衫、淺色運動鞋和可肩背的提包', 'a cream shirt, light sneakers and a convertible bag');
  const custom =
    !tee && !coat && !knit
      ? t('同一件襯衫，試試袖口和配件的三種變化。', 'One shirt, three ways to vary the sleeves and accessories. ')
      : '';
  const context =
    custom +
    t(
      '依照「' + w.goals[aim] + '」搭配，基本款為' + base + '。',
      'Style choice: ' + w.goals[aim] + '. Starting with ' + base + '.',
    );
  const shoesTip = [
    t('褲管反折一次，露出鞋面。', 'Roll the cuffs once to show the top of the shoe.'),
    t('讓褲管自然垂下，鞋帶收進鞋舌內。', 'Let the legs fall straight and tuck away the laces.'),
    mens
      ? t('捲一折褲管，試試露出腳踝。', 'Roll the hems once to show the ankle.')
      : t('讓裙襬蓋住小腿，鞋襪選同色。', 'Match socks to shoes and let the hem fall below mid-calf.'),
  ][piece];
  const looks = [
    {
      time: t('通勤', 'Work'),
      name: coat
        ? t('外套敞開，保留中間的線條', 'Frame the waist with an open jacket')
        : t('把襯衫袖口捲齊', 'Roll both cuffs evenly'),
      how: office,
      opts: { top: officeTee ? 'tee' : 'shirt', coat: coat ? 'jacket' : '', shoe, extras: true, handheld: true },
      wear: [
        officeTee ? whiteTee : shirt,
        ...(office === 'open' ? [whiteTee] : []),
        ...(coat ? [t('綠色西裝外套', 'green blazer')] : []),
        shoes,
      ],
      steps:
        (officeTee
          ? t(
              '白色短袖的下襬往內折，停在腰頭下緣。',
              'Fold the hem of the tee under to meet the bottom of the waistband. ',
            )
          : loose && !tee
            ? t(
                '扣好襯衫，下襬內折到腰頭下方。',
                'Button the shirt and fold the hem under just below the waistband. ',
              )
            : w.moves[aim]) +
        t(
          coat ? '外套敞開，搭配一只手提包。' : '袖口捲到同一高度，搭配手提包。',
          coat
            ? ' Leave the blazer open and carry the bag by its handle.'
            : ' Roll both cuffs to the same height and carry the bag by its handle.',
        ),
      swap: officeTee
        ? t('沒外套就用米白襯衫敞開穿。', 'Swap the blazer for your cream shirt worn open.')
        : coat
          ? t('也可單穿襯衫，把袖口捲到手腕。', 'Skip the blazer and roll the shirt sleeves to the wrists.')
          : t('不想捲袖時，把領口放鬆一顆釦。', 'Leave the sleeves down and open one collar button instead.'),
    },
    {
      time: t('週末', 'Weekend'),
      name: tee
        ? t('一件素 T 就能出門', 'Keep it easy with a plain tee')
        : t('放鬆領口，換雙運動鞋', 'An open collar and sneakers'),
      how: casual,
      opts: { top: tee ? 'tee' : 'shirt', shoe: 'sneaker' },
      wear: [tee ? whiteTee : shirt, trainers],
      steps:
        (loose
          ? t(
              '下襬往內折到腰頭下方，不塞進去。',
              'Turn the hem under just below the waistband without tucking it in.',
            )
          : aim === 1
            ? t('只收正前方，後面保留長度。', 'Tuck in only the front and leave the back long.')
            : t(
                '全紮之後往外拉鬆，留一點皺褶。',
                'Tuck in fully, then pull out a little fabric for a relaxed fold.',
              )) +
        ' ' +
        shoesTip,
      swap: tee
        ? t(
            '沒有素 T 就換米白襯衫，領口放鬆一顆釦。',
            'Swap the tee for the cream shirt and undo one collar button.',
          )
        : t('不加配件，鞋子換成手邊的帆布鞋也可以。', 'Keep accessories minimal. Canvas shoes also work here.'),
    },
    {
      time: t('聚餐', 'Dinner'),
      name: knit
        ? t('用磚紅色換個氣氛', 'Bring in a warm rust tone')
        : scarf
          ? t('加一條小絲巾', 'Tie on a small scarf')
          : t('換個背法，讓手空出來', 'Turn the hand-held bag into a shoulder bag'),
      how: casual,
      opts: { top: knit ? 'knit' : tee ? 'tee' : 'shirt', coat: scarf ? 'scarf' : '', shoe, extras: true },
      wear: [
        knit ? t('磚紅針織衫', 'rust knit') : tee ? whiteTee : shirt,
        ...(scarf ? [t('小絲巾', 'scarf')] : []),
        shoes,
      ],
      steps:
        (loose
          ? t('上衣下襬折到腰頭下方，不用紮。', 'Fold the hem under and leave the top untucked.')
          : aim === 1
            ? t('前方只收一小段，讓後面放鬆。', 'Tuck a small section at the front, leaving the rest loose.')
            : t('紮好上衣，再把腰側拉鬆一些。', 'Tuck the top in, then ease out a little at each side.')) +
        ' ' +
        (scarf
          ? t('絲巾結在領口一側，背上棕色小包。', 'Knot the scarf to one side and wear the bag over your shoulder.')
          : t('理好領口，把提包改成肩背。', 'Smooth the neckline and wear the bag over your shoulder.')),
      swap: knit
        ? t('沒有針織衫就用米白襯衫，搭配深色提包。', 'Try your cream shirt and a dark bag in place of the knit.')
        : t('少一樣配件也沒關係，讓領口保持乾淨。', 'Skip an accessory if needed and keep the neckline simple.'),
    },
  ];
  const checks = [
    [
      t('坐下時檢查前口袋，確認沒有衣料堆積。', 'Sit down and check for fabric bunching around the pockets.'),
      t(
        '起身看看打褶有沒有被撐開、前襬有沒有卡住。',
        'Stand up again. Check that the pleats fall naturally and the hem is free.',
      ),
      mens
        ? t('彎腿坐下，看看口袋有沒有撐開。', 'Bend your knees and check the front pockets for pulling.')
        : t('從側面看看，裙頭是否仍然平整。', 'Check from the side that the skirt waistband lies flat.'),
    ][piece],
    loose
      ? t(
          '抬手再放下，檢查內折的下襬是否滑出。',
          'Raise your arms, then lower them. Check if the fold stays in place.',
        )
      : aim === 1
        ? t('伸手拿東西，確認紮進去的前襬不會被拉出。', 'Reach forward to make sure the front tuck stays in place.')
        : t('舉手再放下，兩側留出活動空間。', 'Reach overhead, then leave room at both sides.'),
    piece === 2 && !mens
      ? t('試著跨一級樓梯，確認裙襬不絆腳。', 'Try a stair step to check that the hem stays clear.')
      : t(
          '穿上打算搭的鞋，走幾步，確認褲腳不踩地。',
          'Walk in the shoes you plan to wear to check that the hems clear the floor.',
        ),
  ];
  const noBuy = [
    t(
      '想換短上衣？先把衣襬折到腰頭，看一下正面和側面，再決定。',
      'Considering a cropped top? Fold up your shirt and check both front and side views before buying.',
    ),
    t(
      '寬褲搭寬上衣也可以。先把襯衫當外搭，讓中間露出一條素色。',
      'Wide trousers can work with relaxed tops. Wear the shirt open over a solid layer before buying a fitted top.',
    ),
    mens
      ? t(
          '先換一雙鞋，捲起褲管試穿，再決定是否需要改短。',
          'Try another shoe and one cuff roll before you pay to shorten the trousers.',
        )
      : t(
          '先鬆開襯衫下方兩顆釦子，將兩側內折，試出短外套的長度。',
          'Undo the two lowest shirt buttons and fold the sides under to preview a cropped jacket length.',
        ),
  ][piece];
  return { bottom, context, looks, checks, noBuy };
}
