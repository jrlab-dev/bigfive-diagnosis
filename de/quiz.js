const main=document.querySelector('main');
const home=main.innerHTML;
const panel=document.getElementById('metrics');
const id='G-9DSFS2TYHG';
let tracking=false,started=false,finished=false;
function tag(){window.dataLayer.push(arguments)}
function setMetrics(allow){
  try{localStorage.setItem('de_analytics',allow?'yes':'no')}catch{}
  if(tracking && !allow){
    window['ga-disable-'+id]=true;
    tag('consent','update',{analytics_storage:'denied'});
    tracking=false;
  }
  if(allow)panel.innerHTML='<button onclick="setMetrics(false)">Einwilligung zur Statistik widerrufen</button>';
  if(!allow){
    panel.innerHTML='<button onclick="changePreference()">Statistik aus · Ändern</button>';
    return;
  }
  try{
    if(location.hostname!=='bigfive.jr-genius.jp'||navigator.webdriver||
       localStorage.getItem('dev_nocount')==='1'||tracking)return;
    const source=document.referrer?new URL(document.referrer).origin:'';
    window['ga-disable-'+id]=false;
    window.dataLayer=window.dataLayer||[];
    tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    tag('js',new Date());
    tag('config',id,{page_location:location.origin+location.pathname,page_referrer:source,
      allow_google_signals:false,allow_ad_personalization_signals:false,cookie_prefix:'bfde',cookie_path:'/de/'});
    const script=document.createElement('script');
    script.src='https://www.googletagmanager.com/gtag/js?id='+id;
    script.referrerPolicy='origin';
    document.head.appendChild(script);
    tracking=true;
  }catch{}
}
const notice=panel.innerHTML;
function changePreference(){
 try{localStorage.removeItem('de_analytics')}catch{}
 if(window['ga-disable-'+id])location.reload();
 else panel.innerHTML=notice;
}
try{
 const preference=localStorage.getItem('de_analytics');
 if(preference)setMetrics(preference==='yes');
}catch{}
const choices=['Trifft gar nicht zu','Trifft eher nicht zu','Teils, teils','Trifft eher zu','Trifft voll zu'];
const traits=[
['Extroversion','#ef8569','Denk an das letzte Gespräch, das dir Energie gegeben hat. Lag es an der Gruppe, der Person oder dem Thema?'],
['Verträglichkeit','#159884','Übe, beide Wünsche auszusprechen. „Ich würde dich gern sehen. Können wir uns heute etwas früher treffen?“'],
['Gewissenhaftigkeit','#1599ba','Welcher kleine Schritt würde dir morgen den Einstieg erleichtern? Leg heute schon alles dafür bereit.'],
['Neurotizismus','#9773bc','Was hilft dir, wenn dich etwas beschäftigt? Vielleicht ein Spaziergang, vielleicht ein Gespräch mit einer vertrauten Person.'],
['Offenheit','#b27b0a','Was würdest du an einem vertrauten Ablauf gern einmal verändern? Probiere es bei nächster Gelegenheit aus.']];
const scenes=['Ein freier Abend','Zwei unterschiedliche Pläne','Ein Projekt mit Abgabetermin','Eine knappe Nachricht ohne Erklärung','Ein Wochenende an einem neuen Ort'];
const examples=[
['Du erholst dich vielleicht am liebsten allein oder zu zweit.','Je nach Tag genießt du Trubel oder Ruhe.','Du fragst vielleicht gleich im Freundeskreis, wer noch Zeit hat.'],
['Du sagst meist klar, was du selbst möchtest, auch bei Gegenwind.','Du wägst ab, wann du nachgibst und wann du bei deinem Vorschlag bleibst.','Dir ist wichtig, dass sich alle in der Lösung wiederfinden.'],
['Du lässt gern Raum für spontane Entscheidungen und kommst oft kurz vor dem Termin in Schwung.','Du setzt dir ein paar feste Ziele und lässt den Weg dorthin offen.','Du teilst die Arbeit vermutlich früh in einzelne Schritte auf.'],
['Du bleibst eher gelassen und wartest auf weitere Informationen.','Wie sehr dich die Nachricht beschäftigt, hängt oft davon ab, wer sie geschickt hat.','Vielleicht gehst du mehrere mögliche Gründe im Kopf durch und spürst länger Anspannung.'],
['Du suchst nach vertrauten Orten oder Aktivitäten, die dir schon einmal gefallen haben.','Du kombinierst gern Bewährtes mit einer neuen Erfahrung.','Du erkundest gerne unbekannte Wege und lässt dich überraschen.']];
let answers=[],pos=0;
function render(html){
 main.innerHTML=html;
 // Preserve one existing slot across questions, including slow consent and ad loads.
 const ad=document.getElementById('ad-choice');
 if(ad){
   if(total===10 || finished)ad.remove();
   else ad.classList.toggle('in-quiz',!!main.querySelector('h1.question'));
 }
 const title=main.querySelector('h1');
 title.tabIndex=-1;
 title.focus({preventScroll:true});
 window.scrollTo(0,0);
}
const total=items.length;
const saveKey='de_progress_v1_'+total;
const links=main.querySelector('nav').outerHTML;
function clearProgress(){try{sessionStorage.removeItem(saveKey)}catch{}}
function reset(){
 clearProgress();answers=[];pos=0;started=finished=false;panel.hidden=false;render(home)
}
function record(action){
 if(tracking)try{tag('event','de_quiz_'+action)}catch{}
}
function ask(){
 panel.hidden=true;
 if(!started){started=true;record('start')}
 if(total>10&&!finished){
   try{sessionStorage.setItem(saveKey,JSON.stringify({answers,pos}))}catch{}
 }
 render(`<small>Frage ${pos+1} von ${total}</small><progress value="${pos+1}" max="${total}"></progress>
 <h1 class="question">${items[pos][0]}</h1>
 <small>Wie gut beschreibt dich das im Alltag?</small>
 ${choices.map((label,i)=>`<button aria-pressed="${answers[pos]===i+1}" onclick="choose(${i+1})">${label}</button>`).join('')}
 <button class="back" onclick="if(pos){pos--;ask()}else if(answers.length){confirmClear()}else reset()">← ${pos?'Vorige Frage':'Zur Übersicht'}</button>`);
}
function confirmClear(){
 render('<h1>Antworten löschen?</h1><button class="primary" onclick="ask()">Weitermachen</button><button onclick="reset()">Löschen und zur Übersicht</button>')
}
// Ignore the second tap after the answer buttons have been replaced.
let answerGuardUntil = 0;
main.addEventListener('click', e => {
 if (!e.detail || !e.target.closest('button[aria-pressed][onclick^="choose("]')) return;
 const now = performance.now();
 if (now < answerGuardUntil) {
  e.preventDefault();
  e.stopImmediatePropagation();
  return;
 }
 answerGuardUntil = now + 300;
}, true);
function choose(value){
 answers[pos++]=value;
 if(pos===total) result();else ask();
}
function score(indices){
 const mean=indices.reduce((s,j)=>s+(items[j][2]?6-answers[j]:answers[j]),0)/indices.length;
 return total===10?(mean<2.5?1:mean<3.5?3:5):Math.round(mean);
}
const special={"30F13154": "only/F/13154.webp", "30M13154": "only/M/13154.webp", "30F13215": "only/F/13215.webp", "30M13215": "only/M/13215.webp", "30F15111": "only/F/15111.webp", "30M15111": "only/M/15111.webp", "30F15151": "only/F/15151.webp", "30M15151": "only/M/15151.webp", "30F15511": "only/F/15511.webp", "30M15511": "only/M/15511.webp", "30F15551": "only/F/15551.webp", "30M15551": "only/M/15551.webp", "30F21511": "only/F/21511.webp", "30M21511": "only/M/21511.webp", "30F22455": "only/F/22455.webp", "30M22455": "only/M/22455.webp", "30F25111": "only/F/25111.webp", "30M25111": "only/M/25111.webp", "30F25135": "only/F/25135.webp", "30M25135": "only/M/25135.webp", "30F25151": "only/F/25151.webp", "30M25151": "only/M/25151.webp", "30F25511": "only/F/25511.webp", "30M25511": "only/M/25511.webp", "30F25551": "only/F/25551.webp", "30M25551": "only/M/25551.webp", "30F31511": "only/F/31511.webp", "30M31511": "only/M/31511.webp", "30F31535": "only/F/31535.webp", "30M31535": "only/M/31535.webp", "30F33433": "only/F/33433.webp", "30M33433": "only/M/33433.webp", "30F34511": "only/F/34511.webp", "30M34511": "only/M/34511.webp", "30F35111": "only/F/35111.webp", "30M35111": "only/M/35111.webp", "30F35151": "only/F/35151.webp", "30M35151": "only/M/35151.webp", "30F35453": "only/F/35453.webp", "30M35453": "only/M/35453.webp", "30F35511": "only/F/35511.webp", "30M35511": "only/M/35511.webp", "30F35551": "only/F/35551.webp", "30M35551": "only/M/35551.webp", "30F41511": "only/F/41511.webp", "30M41511": "only/M/41511.webp", "30F42511": "only/F/42511.webp", "30M42511": "only/M/42511.webp", "30F43152": "only/F/43152.webp", "30M43152": "only/M/43152.webp", "30F44343": "only/F/44343.webp", "30F44351": "only/F/44351.webp", "30M44351": "only/M/44351.webp", "30F44352": "only/F/44352.webp", "30M44352": "only/M/44352.webp", "30F44511": "only/F/44511.webp", "30M44511": "only/M/44511.webp", "30F45111": "only/F/45111.webp", "30M45111": "only/M/45111.webp", "30F45151": "only/F/45151.webp", "30M45151": "only/M/45151.webp", "30F45411": "only/F/45411.webp", "30M45411": "only/M/45411.webp", "30F45511": "only/F/45511.webp", "30M45511": "only/M/45511.webp", "30F45551": "only/F/45551.webp", "30M45551": "only/M/45551.webp", "30F51111": "only/F/51111.webp", "30M51111": "only/M/51111.webp", "30F51151": "only/F/51151.webp", "30M51151": "only/M/51151.webp", "30F51331": "only/F/51331.webp", "30M51331": "only/M/51331.webp", "30F51411": "only/F/51411.webp", "30M51411": "only/M/51411.webp", "30F51511": "only/F/51511.webp", "30M51511": "only/M/51511.webp", "30F51551": "only/F/51551.webp", "30M51551": "only/M/51551.webp", "30F52111": "only/F/52111.webp", "30M52111": "only/M/52111.webp", "30F52151": "only/F/52151.webp", "30M52151": "only/M/52151.webp", "30F52511": "only/F/52511.webp", "30M52511": "only/M/52511.webp", "30F52551": "only/F/52551.webp", "30M52551": "only/M/52551.webp", "30F53151": "only/F/53151.webp", "30M53151": "only/M/53151.webp", "30F53511": "only/F/53511.webp", "30M53511": "only/M/53511.webp", "30F53521": "only/F/53521.webp", "30M53521": "only/M/53521.webp", "30F53551": "only/F/53551.webp", "30M53551": "only/M/53551.webp", "30F54111": "only/F/54111.webp", "30M54111": "only/M/54111.webp", "30F54132": "only/F/54132.webp", "30F54151": "only/F/54151.webp", "30M54151": "only/M/54151.webp", "30F54421": "only/F/54421.webp", "30F54511": "only/F/54511.webp", "30M54511": "only/M/54511.webp", "30F54551": "only/F/54551.webp", "30M54551": "only/M/54551.webp", "30F55111": "only/F/55111.webp", "30M55111": "only/M/55111.webp", "30F55112": "only/F/55112.webp", "30M55112": "only/M/55112.webp", "30F55113": "only/F/55113.webp", "30M55113": "only/M/55113.webp", "30F55114": "only/F/55114.webp", "30M55114": "only/M/55114.webp", "30F55115": "only/F/55115.webp", "30M55115": "only/M/55115.webp", "30F55121": "only/F/55121.webp", "30M55121": "only/M/55121.webp", "30F55131": "only/F/55131.webp", "30M55131": "only/M/55131.webp", "30F55141": "only/F/55141.webp", "30M55141": "only/M/55141.webp", "30F55144": "only/F/55144.webp", "30M55144": "only/M/55144.webp", "30F55151": "only/F/55151.webp", "30M55151": "only/M/55151.webp", "30F55152": "only/F/55152.webp", "30M55152": "only/M/55152.webp", "30F55153": "only/F/55153.webp", "30M55153": "only/M/55153.webp", "30F55154": "only/F/55154.webp", "30M55154": "only/M/55154.webp", "30F55155": "only/F/55155.webp", "30M55155": "only/M/55155.webp", "30F55211": "only/F/55211.webp", "30M55211": "only/M/55211.webp", "30F55251": "only/F/55251.webp", "30M55251": "only/M/55251.webp", "30F55311": "only/F/55311.webp", "30M55311": "only/M/55311.webp", "30F55351": "only/F/55351.webp", "30M55351": "only/M/55351.webp", "30F55411": "only/F/55411.webp", "30M55411": "only/M/55411.webp", "30F55451": "only/F/55451.webp", "30M55451": "only/M/55451.webp", "30F55511": "only/F/55511.webp", "30M55511": "only/M/55511.webp", "30F55512": "only/F/55512.webp", "30M55512": "only/M/55512.webp", "30F55513": "only/F/55513.webp", "30M55513": "only/M/55513.webp", "30F55514": "only/F/55514.webp", "30M55514": "only/M/55514.webp", "30F55515": "only/F/55515.webp", "30M55515": "only/M/55515.webp", "30F55521": "only/F/55521.webp", "30M55521": "only/M/55521.webp", "30F55531": "only/F/55531.webp", "30M55531": "only/M/55531.webp", "30F55541": "only/F/55541.webp", "30M55541": "only/M/55541.webp", "30F55551": "only/F/55551.webp", "30M55551": "only/M/55551.webp", "30F55552": "only/F/55552.webp", "30M55552": "only/M/55552.webp", "30F55553": "only/F/55553.webp", "30M55553": "only/M/55553.webp", "30F55554": "only/F/55554.webp", "30M55554": "only/M/55554.webp", "30F55555": "only/F/55555.webp", "30M55555": "only/M/55555.webp", "120F15133": "secret/F/15133.webp", "120F23251": "secret/F/23251.webp", "120F23313": "secret/F/23313.webp", "120F23353": "secret/F/23353.webp", "120F24154": "secret/F/24154.webp", "120M25132": "secret/M/25132.webp", "120M25221": "secret/M/25221.webp", "120F31555": "secret/F/31555.webp", "120M32553": "secret/M/32553.webp", "120M33443": "secret/M/33443.webp", "120M33515": "secret/M/33515.webp", "120M33551": "secret/M/33551.webp", "120M33553": "secret/M/33553.webp", "120M34452": "secret/M/34452.webp", "120M35122": "secret/M/35122.webp", "120M35133": "secret/M/35133.webp", "120F35423": "secret/F/35423.webp", "120M35541": "secret/M/35541.webp", "120M42551": "secret/M/42551.webp", "120F44515": "secret/F/44515.webp", "120M45213": "secret/M/45213.webp", "120M45431": "secret/M/45431.webp", "120M51531": "secret/M/51531.webp", "120M52521": "secret/M/52521.webp", "120F53111": "secret/F/53111.webp", "120M53111": "secret/M/53111.webp", "120M53531": "secret/M/53531.webp", "120M54421": "secret/M/54421.webp", "120M55331": "secret/M/55331.webp"};
const order=[4,2,0,1,3];
function cardBlock(){
 return '<div class="profile-card center"><h2>Deine Ergebniskarte</h2><p>Wähle ein Motiv. Beim Laden der Figur kann der Bildpfad Rückschlüsse auf dein Profil zulassen. Die Karte entsteht auf deinem Gerät. Speichere sie als PNG, bevor du die Seite neu lädst. Beim Neuladen geht dein Ergebnis verloren.</p><div class="art-choice"><button onclick="drawCard(this,\'F\')">Motiv A</button><button onclick="drawCard(this,\'M\')">Motiv B</button></div><div class="portrait" aria-live="polite"></div></div>';
}
function artPath(version,g,code){
 const key=g+code;
 const fallback=(version===10?'marume243':'renewal243')+'/'+g+'/'+code.replaceAll('2','1').replaceAll('4','5')+'.webp';
 return '/de/characters/v2/'+(special[version+key]||(version===120&&special[30+key])||fallback);
}
async function drawCard(button,g){
 const box=main.querySelector('.portrait');
 button.parentElement.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 const values=order.map(i=>score(items.flatMap((q,j)=>q[1]===i?[j]:[])));
 const art=new Image();
 box.textContent='Karte wird erstellt …';
 box.current=art;
 try{
  art.referrerPolicy='no-referrer';
  const response=await fetch(artPath(total,g,values.join('')),{credentials:'omit',referrerPolicy:'no-referrer'});
  if(!response.ok)throw Error();
  art.src=URL.createObjectURL(await response.blob());
  await art.decode();
  if(box.current!==art||!box.isConnected)return;
  const c=document.createElement('canvas'),x=c.getContext('2d');
  c.width=c.height=960;
  const bg=x.createLinearGradient(0,0,940,940);
  bg.addColorStop(0,'#fff4d9');bg.addColorStop(1,'#ddf7f1');
  x.fillStyle=bg;x.fillRect(0,0,960,960);
  function text(s,a,b,size,color='#193e40'){
   x.fillStyle=color;x.font='bold '+size+'px system-ui,sans-serif';x.fillText(s,a,b);
  }
  order.forEach((i,j)=>{x.fillStyle=traits[i][1];x.beginPath();x.arc(65+j*29,72,11,0,Math.PI*2);x.fill()});
  text('BIG V GENIUS',220,84,34);
  text(total+' Fragen',684,84,32);
  text('Mein Big-Five-Profil',54,195,68);
  const scale=Math.min(404/art.width,576/art.height);
  x.drawImage(art,718-art.width*scale/2,530-art.height*scale/2,art.width*scale,art.height*scale);
  order.forEach((i,j)=>{
   const yy=300+115*j;
   text(traits[i][0],54,yy,34);
   text(values[j]+'/5',442,yy,30);
   for(let k=0;k<5;k++){
    x.fillStyle=k<values[j]?traits[i][1]:'#c9d9d4';
    x.fillRect(56+90*k,yy+22,78,19);
   }
  });
  text('bigfive.jr-genius.jp/de/',54,910,31);
  const img=new Image(),link=document.createElement('a');
  img.alt='Dein Profil mit Motiv '+(g==='F'?'A':'B');
  link.href=img.src=c.toDataURL('image/png');
  link.download='Big-Five-Profil.png';link.textContent='Karte speichern (PNG)';
  box.replaceChildren(img,link);
 }catch{if(box.current===art)box.textContent='Das Bild konnte nicht geladen werden. Bitte wähle das Motiv erneut.'}
 finally{if(art.src)URL.revokeObjectURL(art.src)}
}
function result(){
 clearProgress();
 if(!finished){finished=true;record('complete')}
 const levels=['','Niedrig','Eher niedrig','Mittel','Eher hoch','Hoch'];
 render(`<small>Big-Five-Test · ${total} Fragen</small><h1>Dein Persönlichkeitsprofil</h1>
 <p>Die Werte beschreiben deine Antworten. Sie zeigen keinen Rang im Vergleich zu anderen. Beide Enden jeder Skala haben ihre Stärken.${total===120?' Die Balken zeigen 30 Facetten auf einer Skala von 1 bis 5.':''}</p>
 ${cardBlock()}
 ${[4,2,0,1,3].map(i=>{
 const t=traits[i],indices=items.flatMap((q,j)=>q[1]===i?[j]:[]),v=score(indices);
 const detail=total!==120?'':'<section>'+[...new Set(indices.map(j=>items[j][3]))].map(k=>{
 const mark=score(indices.filter(j=>items[j][3]===k));
 return `<span>${facets[k]}</span><div><meter min="0" max="5" value="${mark}" aria-label="${facets[k]}"></meter> ${mark} / 5 · ${levels[mark]}</div>`
 }).join('')+'</section>';
 return `<article style="--tone:${t[1]}"><strong>${levels[v]}</strong><b>${t[0]}</b><p><small>${scenes[i]}</small><br>${examples[i][v<3?0:v===3?1:2]}</p><div class="callout">${t[2]}</div>${detail}
 <details><summary>Deine ${indices.length} Antworten ansehen</summary>${indices.map(j=>`<p>${j+1}. ${items[j][0]}<br><b>${choices[answers[j]-1]}</b> ${items[j][2]?'(umgekehrt gewertet)':''}</p>`).join('')}</details></article>`
 }).join('')}
 <details><summary>Wie entsteht mein Ergebnis?</summary><p>Jede Antwort zählt 1 bis 5 Punkte. Bei umgekehrt gewerteten Aussagen ziehen wir den Wert von 6 ab. Pro Merkmal bilden wir den Mittelwert aus ${total/5} Antworten. ${total===10?'Unter 2,5 vergeben wir 1 Punkt, ab 3,5 vergeben wir 5 Punkte, dazwischen 3 Punkte.':'Wir runden auf ganze Zahlen, ab 0,5 aufwärts.'} ${total===120?'Für jede Facette gilt dieselbe Rechnung mit vier Antworten.':''}</p></details>
<a class="read" href="/de/guide/" target="_blank" rel="noopener">Die fünf Merkmale verstehen (neuer Tab) ↗</a>
<button class="primary" onclick="reset()">Test wiederholen</button>
<button class="back" onclick="pos=total-1;ask()">← Antworten bearbeiten</button>${links}`);
}
if(total>10)try{
 const saved=JSON.parse(sessionStorage.getItem(saveKey));
 if(saved&&Array.isArray(saved.answers)&&saved.answers.length>0&&saved.answers.length<total&&
    saved.answers.every(x=>Number.isInteger(x)&&x>=1&&x<=5)&&Number.isInteger(saved.pos)&&
    saved.pos>=0&&saved.pos<=saved.answers.length){
   answers=saved.answers;pos=saved.pos;started=true;
   render(`<h1>Weitermachen?</h1><p>Du hast ${answers.length} von ${total} Fragen beantwortet.</p>
   <button class="primary" onclick="ask()">Weiter mit Frage ${pos+1}</button><button onclick="confirmClear()">Antworten löschen</button>${links}`);
 }
}catch{}
