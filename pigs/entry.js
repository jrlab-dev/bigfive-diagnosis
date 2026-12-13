import {ownCode,ownResults} from './rules.js';

const host=document.querySelector('#pigs');
const picker=host.hasAttribute('data-picker');
const query=new URLSearchParams(location.search);
const example=picker && query.get('demo')==='1';
const saved=picker && !example ? ownResults() : [];
const demo=picker && (example || !saved.length);
const code=demo?(example?'31353':'31331'):picker?String(saved[0].code):ownCode(query);
const fromStory=!picker && query.get('ref')==='pigs';
const fromCover=picker && location.hash==='#first';

if (code) {
  host.hidden=false;
  host.style.cssText='display:block;width:100%;max-width:480px;margin:16px auto';
  // Keep the report itself first. Return players land on the story directly.
  if (!picker) document.getElementById('descCard')?.after(host);
  if (fromStory) {
    const bonus=document.getElementById('coinBonusToast');
    if (bonus) {
      host.after(bonus);
      bonus.style.cssText+=';position:static;transform:none;max-width:480px;margin:0 auto 12px;text-align:center;opacity:1';
      const showBonus=()=>{bonus.hidden=!bonus.textContent.trim();};
      if (document.readyState==='loading'||document.readyState==='interactive') {
        document.addEventListener('DOMContentLoaded',showBonus,{once:true});
      }
      showBonus();
    }
  }
  const mount=async()=>{
    try {
      const {render}=await import('./player.js');
      const begin=render(host,code,demo?[]:saved,demo);
      if (fromCover) {
        history.replaceState(history.state,'',location.pathname+location.search);
        begin();
      }
      if (fromStory) host.scrollIntoView({block:'center'});
    } catch {
      const container=host.shadowRoot||host;
      container.textContent='物語の準備ができませんでした。';
      const retry=document.createElement('button');
      retry.textContent='もう一度読み込む';
      retry.onclick=()=>location.reload();
      container.append(retry);
    }
  };
  if (picker || fromStory || !('IntersectionObserver' in window)) mount();
  else {
    host.style.minHeight='380px';
    const observer=new IntersectionObserver(entries=>{
      if (!entries.some(item=>item.isIntersecting)) return;
      observer.disconnect();
      mount();
    },{rootMargin:'240px'});
    observer.observe(host);
  }
}
