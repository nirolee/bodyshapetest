/** 只定位可見的肩髖。初始化位置只是滑桿起點，不能據此推算圍度或尺碼。 */
export function locate(sets) {
  if (!sets?.length) return { reason: 'missing' };
  if (sets.length > 1) return { reason: 'group' };
  const points = [11, 12, 23, 24].map((index) => sets[0][index]);
  if (
    points.some(
      (p) =>
        !p ||
        !Number.isFinite(p.x + p.y) ||
        !(p.visibility >= 0.58) ||
        p.x < 0.01 ||
        p.x > 0.99 ||
        p.y < 0.01 ||
        p.y > 0.98,
    )
  )
    return { reason: 'unclear' };
  const [ls, rs, lh, rh] = points;
  const shoulder = (ls.y + rs.y) / 2,
    hip = (lh.y + rh.y) / 2,
    height = hip - shoulder;
  if (
    height < 0.105 ||
    Math.abs(ls.y - rs.y) > 0.32 * height ||
    Math.abs(lh.y - rh.y) > 0.3 * height ||
    Math.abs(ls.x - rs.x) < 0.05 ||
    Math.abs(ls.x + rs.x - lh.x - rh.x) > 0.28
  )
    return { reason: 'pose' };
  const elbows = [13, 14].map((i) => {
    const p = sets[0][i];
    return p && p.visibility >= 0.65 && p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1
      ? [p.x * 100, p.y * 100]
      : null;
  });
  return {
    elbows,
    points: points.map((p) => [p.x * 100, p.y * 100]),
    shoulder: shoulder * 100,
    hip: hip * 100,
    band: (hip - 0.26 * height) * 100,
    hem: Math.min(95, (hip + 0.05 * height) * 100),
  };
}

// 同時只建立一個 WASM 引擎，避免換圖時兩個載入器並行注入全域腳本。
let engine;
async function open() {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
  const files = await FilesetResolver.forVisionTasks('/studio-runtime/vision-0.10.35');
  return PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: '/models/pose-lite-v1/pose_landmarker_lite.task', delegate: 'CPU' },
    runningMode: 'IMAGE',
    numPoses: 2,
    minPoseDetectionConfidence: 0.58,
    minPosePresenceConfidence: 0.55,
    outputSegmentationMasks: false,
  });
}

export async function detectPose(canvas, signal) {
  if (!engine)
    engine = open().catch((error) => {
      engine = null;
      throw error;
    });
  const runner = await engine;
  if (signal?.aborted) return { reason: 'cancelled' };
  const result = runner.detect(canvas);
  try {
    return locate(result.landmarks);
  } finally {
    result.close?.();
  }
}

export function releasePose() {
  const active = engine;
  if (active)
    active
      .then((runner) => {
        if (engine === active) {
          engine = null;
          runner.close();
        }
      })
      .catch(() => {});
}
