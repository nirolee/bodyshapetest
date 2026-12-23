import test from 'node:test';
import assert from 'node:assert/strict';
import { readChoices,samplePack,packOptions } from '../src/lib/studio/pack-options.js';
import { suggestion,plannerLink,focusNote } from '../src/lib/studio/style-focus.js';
import { workLook } from '../src/lib/studio/work-look.js';
import { shapeBridge } from '../src/lib/studio/shape-bridge.js';
import { personalPlan } from '../server/personal-plan.js';
import { SHAPES } from '../src/lib/shapes.js';

test('九型只带入可编辑衣物偏好，链接没有体型或三围',()=>{
  for (const shape of Object.values(SHAPES)) {
    const {piece,aim,focus}=suggestion(shape.group,true);
    assert.ok(readChoices({...samplePack,piece,aim,focus}));
    assert.equal(plannerLink(shape.group,false),'/style-pack/#plan='+[piece,aim,focus].join('.'));
    assert.equal(plannerLink(shape.group,true),'/zh'+plannerLink(shape.group,false));
    assert.equal((shapeBridge(shape.group,true).match(/<svg /g)||[]).length,2);
  }
  assert.equal(shapeBridge('__proto__',true),'');
  assert.equal(plannerLink('rectangle',true,{piece:'0',aim:'2'}),'/zh/style-pack/#plan=denim.loose.break');
  assert.equal(plannerLink('rectangle',false,{piece:'__proto__'}),'/style-pack/#plan=skirt.waist.break');
});

test('保留旧订单的六个字段与顺序，拒绝未声明的选项',()=>{
  assert.equal(JSON.stringify(readChoices({...samplePack,focus:'auto'})),JSON.stringify(samplePack));
  for(const focus of [1,null,'other','__proto__',{},'pear'])assert.equal(readChoices({...samplePack,focus}),null);
  assert.equal(readChoices({...samplePack,focus:'line',hips:90}),null);
  assert.deepEqual(personalPlan(samplePack,'en'),personalPlan({...samplePack,focus:'auto'},'en'));
});

test('预览与付费通勤卡使用同一套配色和鞋款，三种场景各有对应提示',()=>{
  for(const [tone] of packOptions.tone)for(const [shoes] of packOptions.shoes)for(const focus of ['line','room','break'])for(const lang of ['zh','en']){
    const s={...samplePack,tone,shoes,focus};
    const first=workLook(s,lang==='zh'), {plans}=personalPlan(s,lang);
    assert.equal(first.base.hex,plans[0].base.hex);
    assert.equal(first.accent.hex,plans[0].accent.hex);
    assert.equal(first.casual,plans[0].casual);
    assert.equal(first.coat,plans[0].coat);
    plans.forEach((p,i)=>assert.ok(p.steps[3].includes(focusNote(focus,i,lang==='zh'))));
  }
});
