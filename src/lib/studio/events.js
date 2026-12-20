// 只收集流程階段，不允許參數物件、圖片、衣物顏色、數值、自由輸入和檔名。
const actions = new Set([
  'style_measure_open',
  'style_photo_open',
  'style_photo_selected',
  'style_pose_ready',
  'style_pose_manual',
  'style_pose_group',
  'style_pose_error',
  'style_photo_invalid',
  'style_sample_open',
  'style_compare',
  'style_piece_change',
  'style_color_pick',
  'style_photo_result',
  'style_sample_result',
  'style_from_result',
  'style_photo_measure',
  'style_sample_measure',
  'mens_look_example',
  'style_compare_photo',
  'mens_look_result',
  'mens_look_switch',
  'mens_pack_preview',
  'mens_pack_view',
  'lookbook_preview',
  'lookbook_swap',
  'lookbook_download',
  'pack_offer_view',
  'pack_offer_open',
  'pack_closet_open',
  'size_scan_start',
  'size_scan_ready',
  'size_scan_review',
  'size_scan_error',
  'size_scan_cancel',
  'size_example',
  'size_example_result',
  'size_check_fields',
  'size_compare',
  'tryon_photo',
  'tryon_group',
  'tryon_pose',
  'tryon_manual',
  'tryon_invalid',
  'tryon_adjust',
  'tryon_clear',
  'tryon_compare',
  'tryon_export',
  'tryon_template',
  'tryon_own_top',
  'closet_save',
  'closet_wear',
  'closet_error',
  'closet_delete',
]);
export function studioEvent(action) {
  if (!actions.has(action)) return;
  try {
    if (typeof window?.gtag !== 'function') return;
    window.gtag('event', action, {
      studio_version: 'style_1',
      language: document.documentElement.lang.startsWith('zh') ? 'zh' : 'en',
    });
  } catch {
    /* 停用分析時工具照常運作。 */
  }
}
