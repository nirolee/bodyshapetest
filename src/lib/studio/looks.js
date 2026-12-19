export const swatches = ['#2b4960', '#343739', '#ab8460'];
export const styles = ['full', 'half', 'open'];

export function wardrobeWords(zh, mens, custom = false) {
  const pick = (cn, en) => (zh ? cn : en);
  const labels = [
    pick('直筒牛仔褲', 'Straight jeans'),
    pick('黑色寬褲', 'Wide trousers'),
    mens ? pick('卡其長褲', 'Chinos') : pick('卡其長裙', 'Midi skirt'),
  ];
  const tones = [
    pick('直筒褲', 'Straight pants'),
    pick('寬褲', 'Wide trousers'),
    mens ? pick('休閒長褲', 'Chinos') : pick('長裙', 'Midi skirt'),
  ];
  return {
    labels,
    tones,
    items: custom ? tones : labels,
    goals: [pick('露出腰線', 'Show the waist'), pick('留住後襬', 'Keep the back long'), pick('不想紮', 'No tuck')],
    captions: [pick('整件紮進去', 'Full tuck'), pick('只紮前面', 'Front tuck'), pick('敞開當外搭', 'Open shirt')],
    titles: [
      pick('想看清腰線，先試 B。', 'Try a full tuck to frame your waist.'),
      pick('先只紮正中間，後面留長。', 'Tuck the front. Leave the back loose.'),
      pick('不想紮，讓襯衫敞開。', 'Wear the shirt open as a light layer.'),
    ],
    moves: [
      pick(
        '把襯衫平整紮進去，抬手後留一點鬆量。',
        'Smooth the shirt into the waistband, then reach up to leave a little room.',
      ),
      pick(
        '正前方收進一個手掌寬，兩側順著放下。',
        'Tuck in a palm-width of fabric at the front. Let the sides fall free.',
      ),
      pick(
        '裡面配一件到腰頭的素色上衣，長襯衫自然垂下。',
        'Layer a plain waist-length tee underneath and leave the shirt loose.',
      ),
    ],
    cues: [
      pick('露出褲頭和口袋，直筒褲的線條會更清楚。', 'Leave the pockets visible so you can see the straight cut.'),
      pick('試著露出一小段褲頭，看看打褶和垂墜。', 'Show a little of the waistband so the pleats can fall freely.'),
      mens
        ? pick('讓褲線從腰頭一路往下。', 'Keep the front crease visible.')
        : pick('看看裙頭和前排釦子連成的線條。', 'See how the waistband leads into the row of buttons.'),
    ],
  };
}

export function positionAdvice(zh, aim, gap, scale) {
  const pick = (cn, en) => (zh ? cn : en);
  const near = Math.min(3, (scale || 28) * 0.075);
  if (gap < -near)
    return pick(
      '前襬已在腰頭上方，先不用紮。可以把腰頭提到接近衣襬，比較看看。',
      'Your hem is already above the waistband. Leave it out and try raising the waistband instead.',
    );
  if (gap <= near)
    return aim === 2
      ? pick(
          '前襬已靠近腰頭，可以直接放下，不必再折。',
          'Your hem is near the waistband. Let it hang without folding.',
        )
      : pick(
          '目前就能看到腰頭。抬手、坐下，確認活動時不會拉扯。',
          'The hem meets your waistband. Reach up and sit down to check for pulling.',
        );
  return pick('前襬蓋住了腰頭。', 'The hem covers the waistband. ') + wardrobeWords(zh, false).moves[aim];
}

export function fittingTip(zh, upper, waist, hips) {
  const pick = (cn, en) => (zh ? cn : en);
  if (waist >= Math.min(upper, hips))
    return pick(
      '試著坐下再站起來，確認腰頭不勒、上衣仍有活動空間。',
      'Sit down and stand up to check for tension at the waist and room to move.',
    );
  if (hips - upper >= 5)
    return pick(
      '試著只紮前面，把下襬移到臀部最寬處上方，再比較放下的穿法。',
      'Try a small front tuck so the hem sits above the fullest part of your hips. Compare it with the untucked look.',
    );
  if (upper - hips >= 5)
    return pick(
      '先確認肩膀和胸前活動自如。試著敞開襯衫，加件素色內搭。',
      'Check that the shoulders and chest can move freely. Try the shirt open over a plain tee.',
    );
  return pick(
    '同一件襯衫試試全紮和只紮前面，看看喜歡哪一條腰線。',
    'Compare a full tuck with a small front tuck and choose the waistline you like.',
  );
}
