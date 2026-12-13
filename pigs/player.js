import {experiment,guidedStory,scene} from './rules.js';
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
const wolfOpening={
  wolf_leaves:'戸を閉じた長男の家に、思いきり息を吹きかけた。そのとき、大きな音が！',
  wood_holds:'長男は戸を閉じたまま。家が崩れて、次男の家へ逃げ込んだよ。さあ、どうする？',
  calm_leave:'三びきが逃げ込んだ家はびくともしない。おおかみのあなたは、屋根に上がったよ。',
  original:'長男は戸を閉じたまま。おおかみのあなたは、家に向かって息を吹きかけたよ。'
};
const asset=file=>new URL(file,import.meta.url).href;
const portrait=i=>asset(['straw','wood','brick','wolf'][i]+'.webp');

function review(id,i) {
  if (id.startsWith('karakuri_')) return ['見張りロボが大活躍！',roles[i]+'は新しい仕掛けを考え、きちんと動くか確かめました。開放性と誠実性がともに高めのときに現れる家です。'];
  if (id==='original') return ['三びきはれんがの家で助かった',[
    '長男はおおかみと話し合わず、弟たちと力を合わせました。このお話では、相手の話を聞くかどうかに協調性が関わります。',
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
      <p class="kicker">${host.hasAttribute('data-picker')?'こぶたの家':'三びきのこぶた'}　／　${demo?'見本の性格':'あなたの診断結果'}</p>
      <h2 id="pigs-title">もし、あなたが長男だったら？</h2>
      <button type="button" id="begin" aria-labelledby="action">
        <span class="meadow" aria-hidden="true">
          <span class="sun"></span><span class="cloud"></span>
          <img width="116" height="160" alt="" src="${portrait(0)}">
          <img width="129" height="160" alt="" src="${portrait(3)}">
        </span>
        <span class="hook">家ができたその日、おおかみが来た！<br>あなたの家はどうなるかな？</span>
        <span class="playLabel" id="action"></span>
      </button>
      <p class="context" id="context"></p><p class="note" id="cost">字幕付き・音はオフで開始。動画は1本約1〜2MB。</p>
      <label class="save"><input type="checkbox" id="lite">動画を使わず、文章で遊ぶ</label>
      <details id="options">
        <summary>ほかの役・遊び方</summary>
        <label id="pick-label" hidden>使う診断結果<strong style="display:block" id="pick-name" aria-live="polite"></strong><select id="pick"></select></label>
        <div class="roles">${roles.map((role,i)=>`<button type="button" aria-label="${role}で遊ぶ"><img alt="" width="72" height="90" src="${portrait(i)}"><span><small>${situations[i]}</small>${role}</span></button>`).join('')}</div>
        ${demo?'<a class="extra" id="new" href="../quiz.html?v=10&amp;ref=pigs">自分の性格で遊ぶ（無料の10問）</a>':''}
        ${demo&&original==='31353'?'<a class="extra" href="./">保存した診断結果を使う</a>':''}
        <a class="extra" href="https://big5story.jr-genius.jp/three-pigs/" rel="noreferrer">4人の性格を決める（3D版）</a>
      </details>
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
            <a class="primary" id="diagnose" href="../quiz.html?v=10&amp;ref=pigs" hidden>無料の10問で自分の物語を見る</a>
            <details id="more">
              <summary>もう一度見る・ほかの遊び方</summary>
              <div class="buttons"><button id="replay">もう一度見る</button>
              <button id="another">ほかの役を選ぶ</button></div>
              <a id="full" referrerpolicy="no-referrer" rel="noreferrer">この4人で3D版へ（通信量が多め）</a>
            </details>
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
      const label=(!isNaN(date)?date.toLocaleDateString('ja-JP')+'　':'')+item.version+'問版　'+item.code;
      pick.add(new Option(label,String(i)));
    });
    // Saved labels can predate a rename. Resolve only when the picker is opened.
    const options=$('#options');
    function showName(){
      $('#pick-name').textContent=window.PersonalityTypes?.getName(saved[pick.selectedIndex].code,'')||'';
    }
    async function showCurrentNames(){
      if (!options.open) return;
      try {
        if (!window.PersonalityTypes) await import('../personality-types.js');
        showName();
        options.removeEventListener('toggle',showCurrentNames);
      } catch { /* Date, version and code still identify the result offline. */ }
    }
    options.addEventListener('toggle',showCurrentNames);
    $('#pick-label').hidden=false;
    pick.onchange=()=>{ original=String(saved[pick.selectedIndex].code);showName();welcome(); };
  }
  const lite=$('#lite');
  let role,code,clip,video,page,timer,route,step,filmId,muted=true,reading=false,stalled=false;
  function welcome(){
    route=guidedStory(original);
    const first=clips[route[0].id];
    const secs=Math.round(first.seconds);
    $('#action').textContent=lite.checked?'長男のお話を読む':'▶ 長男のお話を見る（'+secs+'秒）';
    $('#context').textContent=demo
      ?(original==='31353'?'まずは、相手の話をよく聞く長男で体験。':'まずは、家を手早く作る長男で体験。')+'あとで自分の性格でも遊べます。'
      :'ビッグファイブ診断の結果を、長男の性格にしました。';
    $('#cost').hidden=lite.checked;
  }
  lite.checked=!!navigator.connection?.saveData;
  lite.onchange=welcome;
  welcome();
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
    (compare.hidden?$('#diagnose'):compare).focus({preventScroll:true});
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
    v.src=asset(filmId+'.mp4');
    wait(v);
    play(v);
  }
  function start(current,index=-1) {
    step=index;
    const {id,cast}=current;
    ({role,code}=current);
    filmId=id;
    clip=clips[id];
    const changed=original!==code;
    const alt=experiment(role,original);
    const trait=factors[alt.factor].split('（')[0];
    const before=levels[original[alt.factor]],after=levels[alt.value];
    const source=demo?'見本の性格':'あなたの診断結果';
    $('#kind').textContent=(step>=0?(step+1)+' / 3　':'')+(changed?trait+'「'+before+'」→「'+after+'」':source);
    $('#who').textContent='あなたは'+roles[role];
    $('#situation').textContent=step===1
      ?(id==='peace'?'今度は、おおかみの話を聞いてみよう。':'今度は長男が戸を閉めたまま。おおかみはどうするかな？')
      :step===2?(wolfOpening[id]||'三びきが逃げ込んだ最後の家。おおかみのあなたは、どうやって中に入る？')
      :role===0&&id==='original'?'長男のあなたが建てたのは、わらの家。そこに、おおかみがやってきた！':lead[role];
    if(step===1 && original[1]>='4') $('#situation').textContent+=' 映像は結末ごとの見本です。戸を開けるかに注目！';
    $('#full').href='https://big5story.jr-genius.jp/three-pigs/?mode=classic#cast='+cast.join(',');
    const [title,why]=review(id,role);
    $('h3').textContent=title;
    $('#why').textContent=why;
    const change=$('#change');
    compare.hidden=step===2 && demo;
    $('#diagnose').hidden=!compare.hidden;
    if(step===0){
      change.textContent=route[1].id==='peace'
        ?'もし長男が、戸の向こうの声に耳を傾けたら？'
        :'もし長男が、おおかみの話を聞かなかったら？';
      compare.textContent='協調性だけ変えて、別の結末を見る';
    }else if(step===1){
      change.textContent='今度は、最初の性格でおおかみ役に。長男が戸を開けなかったら、どうする？';
      compare.textContent='おおかみになってみる';
    }else if(step===2){
      change.textContent=demo?'ここまでは見本の性格。あなた自身が長男なら、どんな結末になるかな？':'同じ診断結果でも、役を変えるとお話が変わります。次は次男の家を守れるかな？';
      compare.textContent='次男になってみる';
    }else{
      change.textContent=changed
        ?roles[role]+'の'+trait+'を「'+before+'」から「'+after+'」に変えたよ。'
        :roles[role]+'の「'+hints[alt.factor]+'」性格だけ変えたら、どうなるかな？';
      compare.textContent=changed?'元の性格でもう一度見る':trait+'を「'+before+'」から「'+after+'」にして見る';
    }
    $('#more').open=false;
    $('.controls').hidden=false;
    reason.hidden=true;
    $('#situation').hidden=false;
    if (!dialog.open) dialog.showModal();
    else toggle.focus({preventScroll:true});
    dialog.scrollTop=0;
    if (reading) book(); else film();
  }
  function begin(current,index){
    muted=true;
    reading=lite.checked;
    start(current,index);
  }
  $('#begin').onclick=()=>begin(route[0],0);
  root.querySelectorAll('.roles button').forEach((button,i)=>button.onclick=()=>begin(scene(i,original),-1));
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
  compare.onclick=()=>{
    if(step===0 || step===1)start(route[step+1],step+1);
    else if(step===2)start(scene(1,original));
    else start(scene(role,code===original?experiment(role,original).code:original));
  };
  $('#close').onclick=()=>dialog.close();
  $('#another').onclick=()=>{
    dialog.close();
    $('#options').open=true;
    $('#options summary').focus({preventScroll:true});
    $('#options').scrollIntoView({block:'center'});
  };
  dialog.onclose=()=>{if(!dialog.open) release();};
  window.addEventListener('pagehide',()=>{if (dialog.open) dialog.close(); release();});
  return $('#begin').onclick;
}
