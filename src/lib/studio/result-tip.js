import { fittingTip } from './looks.js';

// 只產生本站固定文案和選項索引。尺寸用完即丟，不寫入連結和分析事件。
export function resultTip(zh, upper, waist, hips) {
  if (!document.getElementById('studio')) return '';
  const aim = waist >= Math.min(upper, hips) || upper - hips >= 5 ? 2 : hips - upper >= 5 ? 1 : 0;
  return (
    '<div class="bs-result-tip"><p>' +
    fittingTip(zh, upper, waist, hips) +
    '</p>' +
    '<a href="#bs-stage" data-try-look="' +
    aim +
    '">' +
    (zh ? '看兩種穿法對照' : 'Compare both looks') +
    ' →</a> · <a href="#lookbook">' +
    (zh ? '一件三穿' : 'Three looks') +
    ' →</a> · <a href="' +
    (zh ? '/zh/size-chart/">對照尺碼' : '/size-chart/">Compare sizes') +
    ' →</a></div>'
  );
}
