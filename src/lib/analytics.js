import { FEMALE_SHAPES } from './body-shape.js';

// Only these events and parameters may reach GA. Never spread calculator input.
export const EVENTS = Object.freeze({
  homeMeasureView: 'home_measure_view', homeMeasureStart: 'home_measure_start',
  findShape: 'find_shape', resultShown: 'result_shown',
  toolSubmit: 'tool_submit', toolResult: 'tool_result', toolValidationError: 'tool_validation_error',
  shareCopy: 'share_copy', shareDownload: 'share_download', needsHighHip: 'needs_high_hip',
  sharePrivateDownload: 'share_private_download',
  recheckStart: 'men_recheck_start', recheckComplete: 'men_recheck_complete',
});
const TOOL_CONTEXT = {
  tool: (v) => ['female', 'men', 'whr', 'kibbe'].includes(v),
  source: (v) => ['manual', 'shared_link'].includes(v),
};
const SCHEMA = {
  [EVENTS.homeMeasureView]: {}, [EVENTS.homeMeasureStart]: {},
  [EVENTS.toolSubmit]: TOOL_CONTEXT,
  [EVENTS.toolResult]: TOOL_CONTEXT,
  [EVENTS.toolValidationError]: { ...TOOL_CONTEXT, reason: (v) => ['missing_input', 'out_of_range', 'needs_high_hip'].includes(v) },
  [EVENTS.findShape]: { has_high_hip: (v) => typeof v === 'boolean' },
  [EVENTS.resultShown]: {
    shape: (v) => FEMALE_SHAPES.includes(v),
    stability: (v) => ['near', 'stable', 'rock_solid'].includes(v),
    whr_bucket: (v) => ['p0_24', 'p25_49', 'p50_74', 'p75_100'].includes(v),
  },
  [EVENTS.shareCopy]: {}, [EVENTS.shareDownload]: {}, [EVENTS.needsHighHip]: {},
  [EVENTS.sharePrivateDownload]: {},
  [EVENTS.recheckStart]: {}, [EVENTS.recheckComplete]: {},
};
export function resultParams(shape, flip, percentile) {
  return {
    shape,
    stability: !flip ? 'rock_solid' : flip.cm <= 2 ? 'near' : 'stable',
    whr_bucket: percentile < 25 ? 'p0_24' : percentile < 50 ? 'p25_49' : percentile < 75 ? 'p50_74' : 'p75_100',
  };
}
export function track(event, values = {}) {
  try {
    if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
    if (!Object.hasOwn(SCHEMA, event)) return;
    const params = {};
    for (const [key, valid] of Object.entries(SCHEMA[event])) {
      if (!valid(values[key])) return;
      params[key] = values[key];
    }
    if (event === EVENTS.toolValidationError && ['bust','waist','hips','highHip','chest'].includes(values.field)) params.field = values.field;
    window.gtag('event', event, params);
  } catch { /* Analytics must never interrupt calculation or sharing. */ }
}

// Common events keep historical female-only events comparable. Never include input or results.
export function createToolTracker(tool) {
  let source = 'manual';
  return {
    submit(nextSource = 'manual') { source = nextSource; track(EVENTS.toolSubmit, { tool, source }); },
    result() { track(EVENTS.toolResult, { tool, source }); },
    /** @param {string} reason @param {string} [field] */
    invalid(reason, field) { track(EVENTS.toolValidationError, { tool, source, reason, field }); },
  };
}
