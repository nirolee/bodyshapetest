/** 選檔只在瀏覽器中解碼，縮放時捨棄原始檔案與相機附加資訊。 */
export async function readLocalImage(file, maxEdge = 1440) {
  if (
    !file ||
    !(
      /^image\/(jpeg|jpg|png|webp|avif|heif|heic)$/i.test(file.type) ||
      (!file.type && /\.(png|jpg|jpeg|webp|avif|heif|heic)$/i.test(file.name))
    )
  )
    throw Error('format');
  if (file.size > 20 * 1024 * 1024) throw Error('big');
  const img = new Image();
  const url = URL.createObjectURL(file);
  try {
    img.src = url;
    await img.decode();
    const { naturalWidth: w, naturalHeight: h } = img;
    if (w < 40 || h < 40 || w * h > 64e6 || w / h < 0.12 || w / h > 6) throw Error('size');
    const ratio = Math.min(1, maxEdge / Math.max(w, h));
    const result = document.createElement('canvas');
    result.width = Math.round(w * ratio);
    result.height = Math.round(h * ratio);
    const ctx = result.getContext('2d');
    ctx.drawImage(img, 0, 0, result.width, result.height);
    return result;
  } finally {
    URL.revokeObjectURL(url);
    img.removeAttribute('src');
  }
}

export function paint(target, source) {
  target.width = source?.width || 1;
  target.height = source?.height || 1;
  if (source) target.getContext('2d').drawImage(source, 0, 0);
}

export function readSwatch(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.max(
    0,
    Math.min(canvas.width - 5, Math.round(((event.clientX - rect.left) * canvas.width) / rect.width) - 2),
  );
  const y = Math.max(
    0,
    Math.min(canvas.height - 5, Math.round(((event.clientY - rect.top) * canvas.height) / rect.height) - 2),
  );
  const data = canvas.getContext('2d').getImageData(x, y, 5, 5).data;
  return (
    '#' +
    [0, 1, 2]
      .map((c) => {
        const values = Array.from({ length: 25 }, (_, i) => data[i * 4 + c]).sort((a, b) => a - b);
        return values[12].toString(16).padStart(2, '0');
      })
      .join('')
  );
}
