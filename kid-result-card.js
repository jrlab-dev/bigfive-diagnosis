(function(root){
  'use strict';
  function entry(code){return root.KidCardData&&KidCardData.entries.find(function(r){return r.id===code;});}
  function name(record){var e=record.version==='kid3'?entry(record.code):null;return e?e.name:root.PersonalityTypes?PersonalityTypes.getName(record.code,record.typeName||record.code):record.code;}
  /* 子ども画面のカード表示だけで使う言い換え。name() は図鑑の保存に使うため元の名称のまま返す。 */
  var softNames=[['はぐれ者','マイペース派'],['一匹狼','自分流の人'],['孤高の人','こつこつ派'],['気分屋','正直者']];
  function isChild(record){return /^kid_(e1|e2|jh|self)$/.test(record.relation||'');}
  function displayName(record){
    var n=name(record);
    if(isChild(record))softNames.forEach(function(p){n=n.replace(p[0],p[1]);});
    return n;
  }
  /* 性格コード（開放性・誠実性・外向性・協調性・感受性の順。1＝控えめ、3＝中くらい、5＝強め）から持ち味を組み立てる。 */
  var strengths={
    E:{1:'ひとりの時間を楽しみ、',3:'にぎやかな時も静かな時も楽しみ、',5:'人と過ごすと元気が出て、'},
    A:{1:'思ったことを率直に言えます。',3:'相手にも自分にも目を向けます。',5:'まわりの人を大事にします。'},
    C:{1:'その場の流れに乗れて、',3:'好きなことには力を注ぎ、',5:'決めたことをこつこつ続け、'},
    O:{1:'気に入ったことを深めます。',3:'なじみのことも新しいことも楽しみます。',5:'新しいことに興味を広げます。'},
    N:{1:'気持ちの切り替えも早いほうです。',3:'',5:'先のことをよく気にかけるほうです。'}
  };
  function childDescription(code){
    if(!/^[135]{5}$/.test(code||''))return '';
    return '今は、'+strengths.E[code[2]]+strengths.A[code[3]]+strengths.C[code[1]]+strengths.O[code[0]]+strengths.N[code[4]];
  }
  function el(tag,cls,text){var n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
  function render(host,record,options){
    options=options||{};
    if(host._stopCardEffects)host._stopCardEffects();
    host.replaceChildren();
    var kid=record.version==='kid3',e=kid?entry(record.code):null;
    if(kid&&(!e||!e.art||!e.art[record.gender]))return;
    var rarity=kid?'kid':(root.computeRarity?computeRarity(record.code,record.gender):'r1');
    var card=el('div','kr-card '+(kid?'kr-kid ':'')+'rarity-'+rarity+(options.static?' kr-static':''));
    card.setAttribute('aria-label',displayName(record)+'のカード');
    if(kid)card.style.setProperty('--kid-name-color',record.gender==='F'?'#c9364e':'#1765bb');
    if(kid){card.style.setProperty('--kid-tint',record.gender==='M'?'#b9e6fb':'#f7c5dc');card.appendChild(el('div','kr-holo'));card.appendChild(el('div','kr-tint'));card.appendChild(el('div','kr-light'));}
    else card.appendChild(el('div','kr-bg card-bg'));
    ['holo-cv','foil-cv','glitter-cv'].forEach(function(c){var cv=el('canvas',c);cv.setAttribute('aria-hidden','true');card.appendChild(cv);});
    card.appendChild(el('h2','kr-name',displayName(record)));
    var factors=kid?['S','N','EC']:['O','C','E','A','N'];
    if(!kid)card.appendChild(el('div','kr-code','性格コード '+record.code));
    var figure=el('img','kr-character');figure.alt=displayName(record);figure.decoding='sync';
    if(kid){figure.src='images/kid-art/'+record.gender+'/'+record.code+'.webp';var a=e.art[record.gender];['width','height','left','top'].forEach(function(k){figure.style[k]=a[k]+'%';});}
    else {var candidates=root.ImageResolver?ImageResolver.getCandidates(record.code,record.gender,'30').map(function(c){return c.path;}):[];figure.src=candidates.shift()||'';figure.onerror=function(){if(candidates.length)figure.src=candidates.shift();};}
    card.appendChild(figure);
    var bottom=el('div','kr-bottom'),scores=el('div','kr-scores');
    var colors={S:'#155e8d',N:kid?'#934a75':'#14b8a6',EC:'#27614b',O:'#a477fc',C:'#60a5fa',E:'#fb923c',A:'#f472b6'};
    var kidLabels=['元気さ','気持ちの\n出やすさ','自分を\nととのえる力'];
    var kidLevels=[['控えめ','ほどほど','活発'],['穏やか','ほどほど','はっきり'],['気が移りやすい','時と場合による','じっくり集中']];
    factors.forEach(function(f,i){var row=el('div','kr-score');row.style.setProperty('--factor',colors[f]);
      if(kid){row.appendChild(el('span','kr-score-label',kidLabels[i]));row.appendChild(el('span','kr-score-word',kidLevels[i][Number(record.code[i])-1]));}
      else{row.appendChild(el('span','kr-score-label',{O:'開放性',C:'誠実性',E:'外向性',A:'協調性',N:'感受性'}[f]));var bar=el('span','kr-bar'),fill=el('i');fill.style.width=(Number(record.code[i])/5*100)+'%';bar.appendChild(fill);row.appendChild(bar);row.appendChild(el('span','',record.code[i]));}
      scores.appendChild(row);});
    bottom.appendChild(scores);
    bottom.appendChild(el('p','kr-description',kid?e.text:isChild(record)?childDescription(record.code):root.PersonalityTypes?PersonalityTypes.getDescription(record.code,''):''));
    card.appendChild(bottom);host.appendChild(card);
    if(!options.static&&root.ChildCardEffects)host._stopCardEffects=ChildCardEffects(card,record);
    return card;
  }
  root.KidResultCard=Object.freeze({render:render,name:name,entry:entry});
})(window);
