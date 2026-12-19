import { createWorker } from 'tesseract.js';

// 僅辨識頁面中已縮小、移除原始檔案資訊的像素。模型及 worker 皆走本站固定版本。
const base = new URL('/studio-runtime/ocr-7.0.0', location.origin).href;
function prepare(canvas) {
  const prepared = document.createElement('canvas');
  const scale = Math.min(2, Math.max(1, 1500 / Math.max(canvas.width, canvas.height)));
  const pad = 24;
  prepared.width = Math.round(canvas.width * scale) + 2 * pad;
  prepared.height = Math.round(canvas.height * scale) + 2 * pad;
  const ctx = prepared.getContext('2d');
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, prepared.width, prepared.height);
  ctx.drawImage(canvas, pad, pad, prepared.width - pad * 2, prepared.height - pad * 2);
  return prepared;
}
export async function readChart(canvas, withChinese, signal, progress) {
  if (signal.aborted) throw new Error('canceled');
  let worker,
    timer,
    fail,
    finished = false,
    buffer;
  const interrupted = new Promise((_, reject) => {
    fail = () => reject(new Error('stopped'));
  });
  signal.addEventListener('abort', fail, { once: true });
  try {
    timer = setTimeout(fail, 60000);
    const work = async () => {
      const reader = await createWorker(withChinese ? 'eng+chi_tra' : 'eng', 1, {
        langPath: base,
        workerPath: base + '/worker.min.js',
        corePath: base + '/core',
        workerBlobURL: false,
        cacheMethod: 'none',
        errorHandler: fail,
        logger: (m) => {
          if (!finished && m.status === 'recognizing text') progress(Math.round(m.progress * 100));
        },
      });
      if (signal.aborted || finished) {
        await reader.terminate();
        throw Error('canceled');
      }
      worker = reader;
      await worker.setParameters({
        tessedit_pageseg_mode: '6',
        preserve_interword_spaces: '1',
        user_defined_dpi: '250',
      });
      if (signal.aborted || finished) throw Error('canceled');
      buffer = prepare(canvas);
      const { data } = await worker.recognize(buffer);
      if (data.text.length > 6000) throw Error('too long');
      return data.text
        .trim()
        .replace(/[ \t]+/g, ' ')
        .replace(/([胸腰臀尺]) ([圍围寬宽碼码])/g, '$1$2');
    };
    return await Promise.race([work(), interrupted]);
  } finally {
    finished = true;
    clearTimeout(timer);
    signal.removeEventListener('abort', fail);
    if (buffer) buffer.width = buffer.height = 1;
    if (worker) await worker.terminate();
  }
}
