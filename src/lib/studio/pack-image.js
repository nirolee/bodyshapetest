// 手機用的總覽圖只包含隨卡交付的插圖與建議。網址、訂單識別碼與取件碼不參與繪圖。
export async function saveOutfitImage(plan, gallery) {
  const zh = plan.lang === 'zh';
  const wide = 1080,
    margin = 58,
    thumb = 390,
    gap = 38;
  const textX = margin + thumb + gap;
  const canvas = document.createElement('canvas');
  canvas.width = wide;
  canvas.height = 2900;
  const ctx = canvas.getContext('2d');
  const titles = zh
    ? ['我的三套穿搭', '試試看', '穿好後']
    : ['Three looks for my top', 'Try this', 'Fit check'];
  const font = (px, bold = false) => {
    ctx.font = (bold ? '600 ' : '400 ') + px + 'px system-ui, "Microsoft JhengHei", sans-serif';
  };
  const green = '#164d3b';
  const ink = '#18352b';
  ctx.fillStyle = '#fafaf6';
  ctx.fillRect(0, 0, wide, canvas.height);
  ctx.textBaseline = 'top';
  function lines(message, x, y, width, px, bold = false, color = ink) {
    font(px, bold);
    ctx.fillStyle = color;
    // 標點跟著前一字換行，衣物名稱之間的分隔點也不單獨落在行首。
    const words = zh ? message.match(/.[，。！？、：；）】」』]*/gu) || [] : message.split(/( +)/);
    let line = '';
    for (const word of words) {
      if (ctx.measureText(line + word).width > width && line.trim() && word.trim()) {
        ctx.fillText(line.trim(), x, y);
        line = word.trimStart();
        y += Math.ceil(px * 1.44);
      } else line += word;
    }
    ctx.fillText(line.trim(), x, y);
    return y + Math.ceil(px * 1.44);
  }
  const imgs = await Promise.all(
    [...gallery.querySelectorAll('.pack-board')].map(async (svg) => {
      const img = new Image();
      const copy = svg.cloneNode(true);
      copy.setAttribute('width', '844');
      copy.setAttribute('height', '664');
      img.src =
        'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
      await img.decode();
      return img;
    }),
  );
  if (imgs.length !== 3) throw Error('Preview missing');
  let y = lines(titles[0], margin, 52, wide - 2 * margin, 57, true, green);
  y = lines(plan.topName + '  ·  ' + plan.aim, margin, y + 5, wide - 2 * margin, 33) + 32;
  plan.plans.forEach((row, i) => {
    ctx.fillStyle = '#c2cec5';
    ctx.fillRect(margin, y, wide - 2 * margin, 2);
    y += 36;
    const top = y;
    ctx.drawImage(imgs[i], margin, top, thumb, Math.round((thumb * 332) / 422));
    row.colors.forEach(({ hex }, j) => {
      ctx.fillStyle = hex;
      ctx.fillRect(margin + 132 * j, top + 323, 125, 29);
    });
    const width = wide - textX - margin;
    y = lines(row.when, textX, y, width, 43, true, green);
    y = lines([row.bottom, row.shoe, row.accessory].join(' · '), textX, y + 3, width, 31, true);
    y = lines(titles[1], textX, y + 16, width, 26, true, green);
    y = lines(row.steps[1], textX, y + 1, width, 30);
    y = Math.max(top + 361, y + 4);
    y = lines(titles[2], margin, y + 13, wide - 2 * margin, 26, true, green);
    y = lines(row.fit, margin, y + 1, wide - 2 * margin, 30) + 29;
  });
  y = lines('BodyShapeTest  ·  bodyshapetest.org', margin, y + 13, wide - 2 * margin, 26, true, green) + 44;
  if (y > canvas.height) throw Error('Image dimensions');
  const cropped = document.createElement('canvas');
  cropped.width = wide;
  cropped.height = y;
  cropped.getContext('2d').drawImage(canvas, 0, 0);
  const blob = await new Promise((resolve) => cropped.toBlob(resolve, 'image/png'));
  if (!blob) throw Error('PNG');
  const a = document.createElement('a'),
    href = URL.createObjectURL(blob);
  a.download = 'BodyShapeTest-three-looks.png';
  a.href = href;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 60000);
}
