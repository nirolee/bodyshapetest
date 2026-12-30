import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SHAPES, MALE } from '../src/lib/shapes.js';
import { KIBBE } from '../src/lib/kibbe.js';
import { OFFER, samplePack, readChoices } from '../src/lib/studio/pack-options.js';
import { choicesFromEntry, shirtEntry, shirtTones } from '../src/lib/studio/pack-entry.js';
import { shapeRecipe, quizRecipe } from '../src/lib/studio/outfit-recipes.js';
import { mensLook } from '../src/lib/studio/mens-looks.js';
import { outfitSample } from '../src/lib/studio/result-outfit.js';
import { personalPlan } from '../server/personal-plan.js';
import { flatLay } from '../src/lib/studio/pack-board.js';
import { plannerLink } from '../src/lib/studio/style-focus.js';
import { shapeComparison } from '../src/lib/studio/shape-bridge.js';
import { studioEvent } from '../src/lib/studio/events.js';

test('中英女装九型、男装五型和问卷十三类的三种配色与交付第一套逐项一致', () => {
  let checked = 0;
  for (const zh of [true, false]) {
    for (const [catalog, recipeFor] of [
      [SHAPES, key => shapeRecipe(key, zh)],
      [MALE, key => mensLook(key, zh).recipe],
      [KIBBE, key => quizRecipe(key, zh)],
    ]) {
      const tips = new Set();
      for (const key of Object.keys(catalog)) {
        const recipe = recipeFor(key);
        assert.ok(recipe.tip.length >= 12);
        assert.equal(/[\u3400-\u9fff]/.test(recipe.tip), zh);
        tips.add(recipe.tip);
        for (const tone of shirtTones) {
          const card = outfitSample(recipe, tone, zh);
          if (tone === 'cream' && catalog === MALE) assert.equal(card.href, mensLook(key,zh).pack);
          if (tone === 'cream' && catalog === SHAPES) assert.equal(card.href, plannerLink(SHAPES[key].group,zh));
          assert.match(card.href, /^\/(?:zh\/)?style-pack\/#(?:choose|plan)=(?:denim|wide|chinos|skirt)\.(?:waist|back|loose)\.(?:shirt|room|line|break)(?:\.(?:sky|forest))?$/);
          const choices = choicesFromEntry(new URL(card.href, 'https://example.invalid').hash);
          assert.deepEqual(choices,card.choices);
          assert.equal(choices.tone,tone);
          assert.equal(choices.top,'shirt');
          assert.equal(choices.piece,recipe.piece);
          assert.equal(choices.aim,recipe.aim);
          assert.equal(choices.focus,recipe.focus);
          const plan = personalPlan(choices, zh ? 'zh' : 'en');
          assert.equal(plan.plans.length,3);
          const work = plan.plans[0];
          assert.equal(card.art, flatLay(work, 'shirt', plan.topHex, 'resultoutfit'));
          assert.ok(card.title.includes(work.colors[0].name));
          assert.ok(card.title.toLowerCase().includes(work.bottom.toLowerCase()));
          assert.ok(card.extras.includes(work.accent.name));
          assert.ok(card.extras.includes(work.shoe));
          assert.ok(work.coat);
          checked++;
        }
      }
      assert.equal(tips.size,Object.keys(catalog).length);
    }
  }
  assert.equal(checked,162);
  assert.deepEqual([OFFER.currency,OFFER.amount,OFFER.cents],['USD','4.90',490]);
});

test('衣摆图沿用上衣与下装色，保留比较入口且不重复显示价格', () => {
  for (const tone of shirtTones) {
    const card = outfitSample(shapeRecipe('rectangle',false),tone,false);
    const pair = shapeComparison('rectangle',false,true,{},card.colors);
    assert.equal((pair.match(/<svg /g) || []).length,2);
    assert.ok(pair.includes(card.colors.fabric) && pair.includes(card.colors.shirtColor));
    assert.ok(pair.includes('data-try-look=') && pair.includes('href="/size-chart/"'));
    assert.doesNotMatch(pair,/US\$|data-plan-link/);
  }
  const invalid = shapeComparison('pear',true,false,{}, {fabric:'raw-body-value',shirtColor:'raw-body-value'});
  assert.doesNotMatch(invalid,/raw-body-value/);
});

test('修改下装或穿法后，样卡同步当前选择并移除不匹配的默认建议', () => {
  for (const key of Object.keys(SHAPES)) {
    for (const [piece,i] of ['denim','wide','skirt'].entries()) {
      for (const [aim,j] of ['waist','back','loose'].entries()) {
        const recipe = shapeRecipe(key, true, {piece:String(piece),aim:String(aim),bust:'999',photo:'private'});
        assert.equal(recipe.piece,i);
        assert.equal(recipe.aim,j);
        const card = outfitSample(recipe,'sky',true);
        assert.equal(recipe.tip,'');
        assert.ok(card.tip.startsWith(['整理前襬','前面只收','上衣不紮'][aim]));
        assert.doesNotMatch(JSON.stringify(card),/999|private|bust|photo/i);
      }
    }
  }
});

test('保留旧的穿搭入口，拒绝额外字段、取件码和任意输入', () => {
  assert.deepEqual(choicesFromEntry('#choose=wide.back'), samplePack);
  assert.deepEqual(choicesFromEntry('#choose=wide.back.shirt'), {...samplePack,top:'shirt',tone:'cream'});
  assert.deepEqual(choicesFromEntry('#plan=wide.back.room'), {...samplePack,top:'shirt',tone:'cream',focus:'room'});
  assert.equal(choicesFromEntry('#choose=denim.waist.shirt.sky').tone,'sky');
  for (const hash of [null,42,'#return=abc','#plan=wide.back.room.sky?bust=91','#choose=wide.back.sky',
    '#plan=skirt.loose.line.sky.extra','#plan=pear.waist.room','#choose=denim.back.shirt.unknown',
    '#choose=wide.back.shirt.forest&abc','#plan=skirt.back.__proto__','#plan=wide.back.room.123']) {
    assert.equal(choicesFromEntry(hash),null);
  }
  assert.equal(quizRecipe('__proto__',true),null);
  assert.equal(shapeRecipe('constructor',true),null);
  assert.equal(shirtEntry({piece:'wide',aim:'back',focus:'break.evil'},'sky',true),null);
  assert.equal(shirtEntry({piece:'wide',aim:'back'},'javascript:',false),null);
  assert.equal(readChoices({...samplePack,shape:'triangle'}),null);
});

test('样卡只统计查看、换色和进入自选页，私密交付页不接入站外统计', () => {
  const hits = [];
  globalThis.document = {documentElement:{lang:'en'}};
  globalThis.window = {gtag:(...args)=>hits.push(args)};
  try {
    for (const event of ['result_outfit_view','result_outfit_recolor','result_pack_view','result_pack_intent']) {
      studioEvent(event,{measure:100,choice:'shirt',shape:'triangle',answers:[2]});
      assert.deepEqual(hits.at(-1),['event',event,{studio_version:'style_1',language:'en'}]);
    }
    studioEvent('purchase');
    studioEvent('begin_checkout');
    assert.equal(hits.length,4);
    const read = path => readFileSync(new URL('../src/'+path,import.meta.url),'utf8');
    assert.match(read('components/StylePack.astro'),/privateDelivery/);
    assert.doesNotMatch(read('lib/studio/pack-client.js'),/gtag\(|studioEvent\(/);
  } finally {
    delete globalThis.window;
    delete globalThis.document;
  }
});
