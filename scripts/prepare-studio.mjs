import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// 模型只在首次構建時取得。每次驗證固定版本，避免把不完整或被替換的資源部署到線上。
const posePath = fileURLToPath(new URL('../public/models/pose-lite-v1/pose_landmarker_lite.task', import.meta.url));
const poseURL =
  'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
const validPose = (bytes) =>
  createHash('sha256').update(bytes).digest('hex') ===
  '59929e1d1ee95287735ddd833b19cf4ac46d29bc7afddbbf6753c459690d574a';
async function preparePose() {
  try {
    if (validPose(await readFile(posePath))) return;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(poseURL, { signal: AbortSignal.timeout(45000) });
      if (!response.ok) throw new Error('Pose model HTTP ' + response.status);
      const data = new Uint8Array(await response.arrayBuffer());
      if (!validPose(data)) throw new Error('Pose model checksum mismatch');
      await writeFile(posePath, data);
      return;
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise((resolve) => setTimeout(resolve, 1500 * attempt));
    }
  }
}
await preparePose();

// 跟隨鎖定的 npm 版本發佈，僅在使用者選圖後從同一站點讀取模型和 WASM。
const source = fileURLToPath(new URL('../node_modules/', import.meta.url));
const destination = fileURLToPath(new URL('../public/studio-runtime/', import.meta.url));
async function publish(folder, files) {
  await mkdir(join(destination, folder), { recursive: true });
  for (const file of files) {
    await copyFile(join(source, file), join(destination, folder, file.split('/').pop()));
  }
}
await publish(
  'vision-0.10.35',
  ['vision_wasm_internal', 'vision_wasm_nosimd_internal'].flatMap((name) =>
    ['js', 'wasm'].map((ext) => '@mediapipe/tasks-vision/wasm/' + name + '.' + ext),
  ),
);

// 只有使用者選擇尺寸表截圖才會載入。固定 OEM=1，涵蓋三種瀏覽器的 LSTM 後端。
const ocr = 'ocr-7.0.0';
await publish(ocr, [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js/LICENSE.md',
  '@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  '@tesseract.js-data/chi_tra/4.0.0_best_int/chi_tra.traineddata.gz',
]);
await publish(ocr + '/core', [
  'tesseract.js-core/LICENSE',
  ...['', '-simd', '-relaxedsimd'].map((x) => 'tesseract.js-core/tesseract-core' + x + '-lstm.wasm.js'),
]);
