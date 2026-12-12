import {ownCode,ownResults} from './rules.js';

const host=document.querySelector('#pigs');
const picker=host.hasAttribute('data-picker');
const query=new URLSearchParams(location.search);
const demo=picker && query.get('demo')==='1';
const saved=picker && !demo ? ownResults() : [];
const code=demo?'31353':picker?String(saved[0]?.code??''):ownCode(query);
const fromStory=!picker && query.get('ref')==='pigs';

if (code) {
  host.hidden=false;
  host.style.cssText='display:block;width:100%;max-width:480px;margin:18px auto';
  if (demo) {
    document.getElementById('intro').textContent='見本の性格は「協調性が高め」。まずは長男を押してみよう。診断結果は保存されません。';
    document.getElementById('new').href='./';
    document.getElementById('new').textContent='自分の性格で遊ぶ';
  } else if (picker) {
    document.getElementById('intro').textContent='この端末に保存した自分の結果で遊べます。';
    document.getElementById('new').textContent='もう一度、10問で診断する';
  }
  if (fromStory) {
    // Leave the report and collection layout intact for normal visits.
    document.getElementById('collectBox').before(host);
    host.scrollIntoView({block:'center'});
  }
  const mount=async()=>{
    try {
      const {render}=await import('./player.js');
      render(host,code,saved,demo);
      if (fromStory) host.scrollIntoView({block:'center'});
    } catch {
      host.textContent='物語の準備ができませんでした。';
      const retry=document.createElement('button');
      retry.textContent='もう一度読み込む';
      retry.onclick=()=>location.reload();
      host.append(retry);
    }
  };
  if (picker || fromStory || !('IntersectionObserver' in window)) mount();
  else {
    // Reserve the space only for eligible results. No media preload.
    host.style.minHeight='240px';
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(item=>item.isIntersecting)) return;
      observer.disconnect();
      mount();
    },{rootMargin:'320px'});
    observer.observe(host);
  }
}
