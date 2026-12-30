import { fashion } from './figure.js';
import { suggestion, plannerLink } from './style-focus.js';
import { OFFER, labelFor } from './pack-options.js';

export function shapeBridge(group, zh, studio = false, staticGuide = false, selected = {}) {
  return renderPair(group, zh, { studio, staticGuide, selected });
}

export function shapeComparison(group, zh, studio, selected, colors) {
  return renderPair(group, zh, { studio, selected, colors, comparisonOnly: true });
}

function renderPair(group, zh, { studio, selected, staticGuide = false, colors = {}, comparisonOnly = false }) {
  const choice=suggestion(group,zh,selected);
  const link=plannerLink(group,zh,selected);
  if (!choice) return '';
  const t=(cn,en)=>zh?cn:en;
  const piece=['denim','wide','skirt'].indexOf(choice.piece);
  const aim=['waist','back','loose'].indexOf(choice.aim);
  const variant=['full','half','loose'][aim];
  const label=labelFor('piece',choice.piece,zh);
  const other=variant==='loose'?'half':'loose';
  const caption=(how)=> how==='loose'?t('自然垂放','Untucked'):how==='half'?t('前短後長','Front tuck'):t('紮入腰頭','Tucked in');
  const looks=[variant,other].map((how,i)=>
    '<figure>'+fashion(piece,how,{guide:true,id:(staticGuide?'guidepair':'startlook')+i,
      fabric:colors.fabric,shirtColor:colors.shirtColor})+'<figcaption>'+
    (i?'':t('先試 · ','Try first · '))+caption(how)+'</figcaption></figure>').join('');
  const comparison = '<section class="shape-pair"><div class="shape-figures">'+looks+'</div><div>'+
    '<h4>'+t('同一件','Two looks · ')+label+(zh?'，兩種穿法':'')+'</h4>'+
    '<p>'+choice.tip+'</p><small>'+t('穿法示意，並非依你的尺寸繪製。','Styling examples, not a rendering of your body.')+'</small>'+
    (comparisonOnly ? '' : '<a class="plan-link" data-plan-link="'+link+'" href="'+(staticGuide ? link.split('#')[0]+'#planner' : link)+'">'+t('免費預覽我的通勤搭配','Preview my work outfit free')+' →</a>')+
    (studio ?
    '<a class="compare-link" data-try-look="'+aim+'" data-try-piece="'+piece+'" href="#bs-stage">'+t('回到試衣間換穿法','Compare in the fitting room')+' →</a> · <a class="compare-link" href="'+(zh?'/zh':'')+'/size-chart/">'+t('對照尺碼','Compare sizes')+'</a>':'')+
    (comparisonOnly ? '' : '<small>'+t('可自行換衣。三套完整穿搭卡 US$','Edit the outfit. Three full cards for US$')+OFFER.amount+
    t('，一次付費，適用稅額另計。',' once, plus applicable tax.')+'</small>')+'</div></section>';
  if (!comparisonOnly) return comparison;
  return '<details class="result-comparison"><summary>' +
    t('比較兩種衣襬穿法','Compare two ways to wear the hem') + '</summary>' + comparison + '</details>';
}
