import { EVENTS, track } from './analytics.js';

// 只觀察英文首頁的測量欄。不讀取欄位值，切換單位或還原分享連結不算開始填寫。
export function bindHomeMeasure(fields, browser = window) {
  const doc = fields.ownerDocument;
  let visible = false, seen = false, timer, observer;
  const cancel = () => browser.clearTimeout(timer);
  function recordView() {
    if (seen || !visible || doc.visibilityState !== 'visible') return;
    seen = true;
    cancel();
    observer?.disconnect();
    doc.removeEventListener('visibilitychange', schedule);
    track(EVENTS.homeMeasureView);
  }
  function schedule() {
    cancel();
    if (!seen && visible && doc.visibilityState === 'visible') timer = browser.setTimeout(recordView, 500);
  }
  function start(event) {
    if (!event.isTrusted || !event.target.matches('input[type="number"]')) return;
    fields.removeEventListener('input', start);
    recordView();
    track(EVENTS.homeMeasureStart);
  }
  fields.addEventListener('input', start);
  if (!browser.IntersectionObserver) return;
  observer = new browser.IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= .5;
    schedule();
  }, { threshold: .5 });
  observer.observe(fields);
  doc.addEventListener('visibilitychange', schedule);
}
