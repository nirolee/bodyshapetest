import test from 'node:test';
import assert from 'node:assert/strict';
import {locate} from '../src/lib/studio/pose.js';
import {positionAdvice, wardrobeWords, fittingTip} from '../src/lib/studio/looks.js';
import {fashion} from '../src/lib/studio/figure.js';
import {studioEvent} from '../src/lib/studio/events.js';

test('拍照沒有可靠肩髖時改用手動，不用預設數值代替檢測',()=>{
  const joints=[];
  for(const [index,x,y] of [[11,.3,.21],[12,.65,.22],[23,.36,.57],[24,.61,.55]])joints[index]={x,y,visibility:.98};
  const guide=locate([joints]);
  assert.equal(guide.points.length,4);
  assert.ok(guide.shoulder<guide.band && guide.band<guide.hip && guide.hip<guide.hem);
  assert.equal(locate([joints,joints]).reason,'group');
  assert.equal(locate([]).reason,'missing');
  joints[11].visibility=.12;
  assert.equal(locate([joints]).reason,'unclear');
  joints[11].visibility=.85;joints[11].y=.89;
  assert.equal(locate([joints]).reason,'pose');
});

test('短上衣不繼續建議紮衣，考慮衣襬位置、選項和輸入的比例',()=>{
  assert.match(positionAdvice(true,0,-8,32),/不用紮/);
  assert.match(positionAdvice(false,2,1,32),/without folding/);
  assert.match(positionAdvice(false,1,10,32),/palm-width/);
  assert.match(fittingTip(true,89,68,99),/前面/);
  assert.match(wardrobeWords(true,true).labels[2],/褲/);
  assert.match(wardrobeWords(false,false).labels[2],/skirt/);
});

test('插圖參數不允許外部內容、HTML 或網址',()=>{
  const injection='\"><script>bad</script>';
  assert.doesNotMatch(fashion(0,'loose',{fabric:injection,id:injection}),/script>|bad/);
  assert.match(fashion(2,'half',{fabric:'#1245ab',mens:true}),/#1245ab/);
});

test('事件白名單只允許固定步驟，不傳遞圖片、檔名、圍度或取色',()=>{
  const seen=[];
  globalThis.window={gtag:(...args)=>seen.push(args)};
  globalThis.document={documentElement:{lang:'zh-Hant'}};
  try {
    studioEvent('style_photo_result',{photo:'PRIVATE',waist:10});
    studioEvent('unknown');
    assert.deepEqual(seen,[['event','style_photo_result',{studio_version:'style_1',language:'zh'}]]);
    globalThis.window.gtag=()=>{throw Error('blocked')};
    assert.doesNotThrow(()=>studioEvent('style_photo_open'));
  } finally {delete globalThis.window;delete globalThis.document}
});
