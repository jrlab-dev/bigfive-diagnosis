import {ending,experiment} from './rules.js';
import {casts} from './routes.js';
import {clips} from './clips.js';

const roles=['長男','次男','三男','おおかみ'];
const lead=[
  'あなたの家に、おおかみがやってきました。戸の向こうで、何が起きるかな？',
  'おおかみに追われた長男が、あなたの家へ走ってきます。ふたりを守れるかな？',
  '逃げてきた兄たちを迎えるのは、三男のあなた。最後の家を守れるかな？',
  'あなたは、こぶたの家にやってきたおおかみ。どんな出会いが待っているかな？'
];
const factors=['開放性','誠実性','外向性','協調性','感受性（神経症傾向）'];
const levels={1:'低め',2:'低め',3:'中くらい',4:'高め',5:'高め'};
const situations=['最初の家の','兄を迎える','最後の家の','家を訪ねる'];
const hints=['新しい方法を試す','しっかり準備する','元気に動く','相手と力を合わせる','変化に気づく'];
const asset=file=>new URL(file,import.meta.url).href;
const portrait=i=>asset(['straw','wood','brick','wolf'][i]+'.webp');

function review(id,i) {
  if (id.startsWith('karakuri_')) return ['見張りロボが大活躍！',roles[i]+'は新しい仕掛けを考え、きちんと動くか確かめました。開放性と誠実性がともに高めのときに現れる家です。'];
  if (id==='original') return ['三びきはれんがの家で助かった',[
    'おおかみとの話し合いには至らず、長男の家は風に負けました。弟たちのもとへ走り、最後は力を合わせて身を守りました。',
    '次男は兄を家に入れました。ふたりの家が風に耐えられなくなると、今度は一緒に弟を頼りました。',
    '三男が念入りに準備した家は、風にびくともしません。屋根の音にも気づいて、兄たちと協力しました。',
    'おおかみは粘り強く別の入り口を探し、煙突を見つけました。その間に三びきも準備を進めていました。'
  ][i]];
  if (id.endsWith('_holds')) {
    const owner=id==='straw_holds'?'長男':'次男';
    return [owner+'の家が持ちこたえた',i===3?'このお話では、外向性がおおかみの息の強さに関わります。今回は次男の家のほうが丈夫でした。':owner+'は家の作りを念入りに確かめました。誠実性が高めのときの備えが、強い風から家を守りました。'];
  }
  return ({
    peace:['最初の家で、ふたりは友だちに','おおかみが話しかけ、長男も耳を傾けました。ふたりの協調性がともに高めだと、ここで話し合いが始まります。'],
    all_fall:['三びきで外へ逃げた','最後の家よりも風のほうが強く、三男も外へ。今度は、家を建てるときの備えを変えるとどうなるでしょう？'],
    wolf_leaves:['おおかみもびっくり','家がくずれる大きな音に驚いたおおかみ。音に敏感なうえ、追いかけ続けるよりも帰ることを選びました。'],
    brick_two_blows:['二度吹いて、おおかみは帰った','おおかみがどこまで粘るかと、三男の家の備えが分かれ道。二度目の風にも家は負けませんでした。'],
    no_chimney:['戸の前でひと休み','おおかみは何度も同じ方法を試しました。このお話では、開放性が別の入り口を探す工夫に関わります。'],
    calm_leave:['おおかみは落ち着いて引き返した','熱さに気づいたおおかみは、慌てずに屋根へ戻りました。感受性（神経症傾向）が低めのときの結末です。'],
    bomb:['三びきは家の外へ','おおかみは風が通じないと気づくと、新しい方法を思いつき、試してみました。開放性と誠実性が関わる結末です。']
  })[id];
}

export function render(host,original,saved,demo=false) {
  const root=host.attachShadow({mode:'open'});
  root.innerHTML=`
    <link rel="stylesheet" href="${asset('player.css')}">
    <section class="panel" aria-labelledby="pigs-title">
      <p class="kicker">${host.hasAttribute('data-picker')?'性格で変わるお話':'三びきのこぶた'}　／　約30〜50秒</p>
      <h2 id="pigs-title">だれになって遊ぶ？</h2>
      <p>${demo?(original==='31353'?'まずは長男を押してみよう。見本は、相手と力を合わせるのが得意な性格です。':'絵を押すと始まるよ。見本は、しっかり準備するのが得意な性格です。'):'選んだ役が、あなたの診断結果と同じ性格になります。絵を押すと始まります。'}</p>
      <select id="pick" aria-label="使う診断結果" hidden></select>
      <div class="roles">${roles.map((role,i)=>`<button type="button" aria-label="${role}で遊ぶ"><img alt="" width="72" height="90" src="${portrait(i)}"><span><small>${situations[i]}</small>${role}</span></button>`).join('')}</div>
      <p class="note">字幕付き・音はオフで開始（動画1本 約1〜2MB）</p>
      <label class="save"><input type="checkbox" id="lite">動画を読み込まず、文章で遊ぶ</label>
    </section>
    <dialog aria-labelledby="who">
      <div class="head"><div><p class="kicker" id="kind"></p><strong id="who"></strong></div><button type="button" id="close">閉じる ×</button></div>
      <p id="situation"></p>
      <div class="layout">
        <div class="stage">
          <div id="film"></div><div id="book" hidden><img alt="" id="face"></div>
          <p id="cap"></p><p id="message" role="status"></p>
        </div>
        <div>
          <div class="controls">
            <progress value="0" aria-label="お話の進み具合"></progress>
            <div class="buttons"><button id="toggle" class="primary"></button><button id="sound">音を出す</button></div>
            <p class="note" id="size"></p>
            <button id="read">文章で読む</button>
          </div>
          <div class="reason" hidden tabindex="-1">
            <p class="kicker">どうしてこの結末に？</p>
            <h3></h3><p id="why"></p>
            <p id="change"></p>
            <button class="primary" id="compare"></button>
            <div class="buttons"><button id="replay">もう一度</button>
            <button id="another">役を選び直す</button></div>
            <a id="full" referrerpolicy="no-referrer" rel="noreferrer">この4人で3D版へ（通信量が多め）</a>
          </div>
        </div>
      </div>
    </dialog>`;
  const $=selector=>root.querySelector(selector);
  const dialog=$('dialog'),pick=$('#pick'),progress=$('progress');
  const toggle=$('#toggle'),sound=$('#sound'),cap=$('#cap'),message=$('#message');
  const reason=$('.reason'),compare=$('#compare');
  if (saved.length) {
    saved.forEach((item,i)=>{
      const date=new Date(item.date);
      const label=(!isNaN(date)?date.toLocaleDateString('ja-JP')+'　':'')+item.version+'問版　'+(item.typeName||'自分の結果');
      pick.add(new Option(label,String(i)));
    });
    pick.hidden=false;
    pick.onchange=()=>{ original=String(saved[pick.selectedIndex].code); };
  }
  const lite=$('#lite');
  lite.checked=!!navigator.connection?.saveData;
  let role,code,clip,video,alt,page,timer,muted=true,reading=false,stalled=false;
  function release(){
    clearTimeout(timer);
    stalled=false;
    const old=video;
    video=null;
    if (old) {
      old.pause();
      old.removeAttribute('src');
      old.load();
      old.remove();
    }
  }
  function finish(){
    clearTimeout(timer);
    message.textContent='おしまい';
    progress.value=progress.max;
    reason.hidden=false;
    $('#situation').hidden=true;
    $('.controls').hidden=true;
    compare.focus({preventScroll:true});
    dialog.scrollTop=0;
  }
  function textPage(n) {
    page=n;
    cap.textContent=clip.lines[n][1];
    message.textContent='お話を読む　'+(n+1)+' / '+clip.lines.length;
    progress.max=clip.lines.length;
    progress.value=n+1;
    toggle.textContent='次へ';
    if (n===clip.lines.length-1) finish();
  }
  function book(){
    release();
    reading=true;
    $('#book').hidden=false;
    $('#face').src=portrait(role);
    sound.hidden=true;
    $('#read').textContent='映像で見る（約'+Math.ceil(clip.bytes/1e5)/10+'MB）';
    $('#size').textContent='文章で読むと動画を読み込みません。';
    textPage(0);
  }
  function play(v){
    v.play().catch(()=>{
      if (video===v && !v.error && v.paused) {
        message.textContent='再生を押すと始まります。';
        toggle.textContent='再生';
      }
    });
  }
  function wait(v){
    clearTimeout(timer);
    message.textContent='映像を準備中…';
    timer=setTimeout(()=>{
      if (v!==video || v.ended) return;
      stalled=true;
      message.textContent='読み込みに時間がかかっています。文章でも読めます。';
      toggle.textContent='再読み込み';
    },10000);
  }
  function film(){
    release();
    reading=false;
    $('#book').hidden=true;
    $('#read').textContent='文章で読む';
    sound.hidden=false;
    sound.textContent=muted?'音を出す':'音を消す';
    toggle.textContent='一時停止';
    $('#size').textContent='約'+Math.ceil(clip.bytes/1e5)/10+'MB ・ '+Math.round(clip.seconds)+'秒 ・ AI音声';
    progress.max=clip.seconds;
    progress.value=0;
    cap.textContent=clip.lines[0][1];
    const v=video=document.createElement('video');
    v.style.aspectRatio='576 / '+clip.height;
    v.muted=muted;
    v.playsInline=true;
    v.setAttribute('aria-label',roles[role]+'の物語。字幕は映像の下に表示します。');
    $('#film').append(v);
    v.onplaying=()=>{
      if (v!==video) return;
      clearTimeout(timer);
      stalled=false;
      message.textContent='';
      toggle.textContent='一時停止';
    };
    v.onwaiting=()=>{if (v===video && !v.paused) wait(v);};
    v.onpause=()=>{
      if (v!==video || v.ended) return;
      clearTimeout(timer);
      message.textContent='一時停止中';
      toggle.textContent='つづきから';
    };
    v.ontimeupdate=()=>{
      if (v!==video) return;
      progress.value=v.currentTime;
      const line=clip.lines.filter(([t])=>t<=v.currentTime).pop()[1];
      if (cap.textContent!==line) cap.textContent=line;
    };
    v.onended=()=>{if (v===video) finish();};
    v.onerror=()=>{
      if (v!==video) return;
      clearTimeout(timer);
      message.textContent='読み込めませんでした。文章でも読めます。';
      toggle.textContent='再読み込み';
    };
    v.src=asset(ending(role,code)+'.mp4');
    wait(v);
    play(v);
  }
  function start(next) {
    code=next;
    const id=ending(role,code);
    clip=clips[id];
    const changed=original!==code;
    alt=experiment(role,original);
    const intro=changed?factors[alt.factor]+'だけ「'+levels[alt.value]+'」に変更':demo?'三びきのこぶた　／　見本の性格':'三びきのこぶた　／　あなたの診断結果';
    $('#kind').textContent=intro;
    $('#who').textContent='あなたは'+roles[role];
    $('#situation').textContent=role===0 && id==='original'
      ? 'あなたはわらの家を建てました。そこへ、おおかみが強い息を吹きかけます。'
      : lead[role];
    const cast=casts[role].slice();
    cast[role]=code;
    $('#full').href='https://big5story.jr-genius.jp/three-pigs/?mode=classic#cast='+cast.join(',');
    const [title,why]=review(id,role);
    $('h3').textContent=title;
    $('#why').textContent=why;
    const trait=factors[alt.factor].split('（')[0];
    const before=levels[original[alt.factor]],after=levels[alt.value];
    $('#change').textContent=changed
      ?roles[role]+'の'+trait+'を「'+before+'」から「'+after+'」に変えたよ。'
      :roles[role]+'の「'+hints[alt.factor]+'」性格だけ変えたら、どうなるかな？'+(demo?'':' 診断結果は変わりません。');
    compare.textContent=changed?'元の性格でもう一度見る':trait+'を「'+before+'」から「'+after+'」にして見る';
    $('.controls').hidden=false;
    reason.hidden=true;
    $('#situation').hidden=false;
    if (!dialog.open) dialog.showModal();
    else toggle.focus({preventScroll:true});
    dialog.scrollTop=0;
    if (reading) book(); else film();
  }
  root.querySelectorAll('.roles button').forEach((button,i)=>button.onclick=()=>{
    role=i;
    muted=true;
    reading=lite.checked;
    start(original);
  });
  $('#replay').onclick=()=>{
    reason.hidden=true;
    $('.controls').hidden=false;
    $('#situation').hidden=false;
    dialog.scrollTop=0;
    toggle.focus({preventScroll:true});
    if (reading) textPage(0);
    else {
      cap.textContent=clip.lines[0][1];
      progress.value=0;
      video.currentTime=0;
      play(video);
    }
  };
  toggle.onclick=()=>{
    if (reading) textPage(page+1);
    else if (video.error || stalled) film();
    else if (video.paused) play(video);
    else video.pause();
  };
  sound.onclick=()=>{
    muted=!muted;
    video.muted=muted;
    sound.textContent=muted?'音を出す':'音を消す';
  };
  $('#read').onclick=()=>{
    reason.hidden=true;
    $('#situation').hidden=false;
    dialog.scrollTop=0;
    if (reading) film(); else book();
  };
  compare.onclick=()=>start(code===original?alt.code:original);
  $('#close').onclick=$('#another').onclick=()=>dialog.close();
  dialog.onclose=()=>{if(!dialog.open) release();};
  window.addEventListener('pagehide',()=>{if (dialog.open) dialog.close(); release();});
}
